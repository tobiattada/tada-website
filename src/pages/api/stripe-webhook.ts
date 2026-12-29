import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { CHOICE_LABEL, loadIntake, saveIntake } from '../../lib/intake'
import { OrdersNotConfigured, sendToOrderFunction } from '../../lib/orders'
import { loadSnapshot } from '../../lib/snapshot'
import { verifyStripeSignature } from '../../lib/stripe'

export const prerender = false

interface StripeAddress {
  line1?: string
  line2?: string
  city?: string
  state?: string
  postal_code?: string
  country?: string
}
interface StripeSession {
  id: string
  payment_status?: string
  amount_total?: number
  created?: number
  customer_email?: string
  customer_details?: { email?: string; phone?: string; name?: string }
  shipping_details?: { name?: string; address?: StripeAddress }
  collected_information?: { shipping_details?: { name?: string; address?: StripeAddress } }
  total_details?: { amount_discount?: number; amount_shipping?: number; amount_tax?: number }
  metadata?: Record<string, string>
}

const ok = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

// Stripe calls this after a payment. Anything that is not a correctly signed Stripe message is rejected.
export const POST: APIRoute = async ({ request }) => {
  const secret = env('STRIPE_WEBHOOK_SECRET')
  if (!secret) return ok({ error: 'Webhook is not configured.' }, 503)

  const raw = await request.text()
  if (!verifyStripeSignature(raw, request.headers.get('stripe-signature'), secret)) {
    return ok({ error: 'Bad signature.' }, 400)
  }

  const event = JSON.parse(raw) as { type: string; data: { object: StripeSession } }
  if (event.type !== 'checkout.session.completed' || event.data.object.payment_status !== 'paid') {
    return ok({ received: true })
  }

  const s = event.data.object
  const ship = s.collected_information?.shipping_details ?? s.shipping_details
  // The purchased ketubah's picture and the site's address, for the email.
  const siteUrl = (env('SITE_URL') || new URL(request.url).origin).replace(/\/$/, '')
  const snapshot = await loadSnapshot().catch(() => null)
  const bought = snapshot?.ketubahs.find((k) => k.slug === s.metadata?.ketubah)
  const itemImage = bought?.cover || bought?.photos?.find(Boolean) || null

  // The answers saved at checkout.
  const details: Record<string, string> = { ...(s.metadata ?? {}) }
  // Buyers who sent their own text gave no names, so the order goes by the name on the shipping address.
  if (!details.partner1 && !details.partner2) details.partner1 = ship?.name ?? s.customer_details?.name ?? ''
  let attachments: { filename: string; content: string }[] = []
  let intake = null
  try {
    intake = await loadIntake(details.intake_id)
  } catch (err) {
    console.error('Could not read the saved answers:', err)
  }
  if (details.intake_id && !intake) {
    // Storage can lag a little behind, so ask Stripe to try again for the first quarter hour.
    if (Date.now() / 1000 - (s.created ?? 0) < 900) return ok({ error: 'Saved answers not ready yet.' }, 500)
    details.text_notes = 'The answers from checkout could not be found. Please ask the couple for them.'
  }
  if (intake) {
    details.text_notes = [CHOICE_LABEL[intake.choice], intake.textName && `Text: ${intake.textName}`, intake.summary].filter(Boolean).join('\n')
    if (intake.file) {
      details.text_link = `${siteUrl}/api/intake-file?id=${details.intake_id}`
      attachments = [intake.file]
    } else if (intake.ownLink) details.text_link = intake.ownLink
    if (intake.choice === 'later') details.finish_link = `${siteUrl}/art/finish-text?order=${details.intake_id}`
  }

  let result: Record<string, unknown> = {}
  try {
    // Marking it paid keeps it for good and opens the "finish your text" link.
    if (intake && !intake.paid) await saveIntake(details.intake_id, { ...intake, paid: true })
    result = await sendToOrderFunction({
      siteUrl,
      itemImage,
      action: 'order',
      orderId: s.id,
      paidAt: new Date((s.created ?? Date.now() / 1000) * 1000).toISOString(),
      email: s.customer_details?.email ?? s.customer_email ?? '',
      phone: s.customer_details?.phone ?? '',
      shipTo: { name: ship?.name ?? s.customer_details?.name ?? '', ...(ship?.address ?? {}) },
      total: (s.amount_total ?? 0) / 100,
      discount: (s.total_details?.amount_discount ?? 0) / 100,
      shippingFee: (s.total_details?.amount_shipping ?? 0) / 100,
      tax: (s.total_details?.amount_tax ?? 0) / 100,
      details,
      attachments,
    })
  } catch (err) {
    // Nothing to send the order to yet: the payment is safe in Stripe, so answer normally instead of making Stripe retry.
    if (err instanceof OrdersNotConfigured) {
      console.warn('Order received but no email or tracker is set up:', s.id)
      return ok({ received: true, notified: false })
    }
    // A failure answer makes Stripe retry the notice for a few days, so an order is not lost.
    console.error('Could not record the order:', err)
    return ok({ error: 'Could not record the order.' }, 500)
  }
  // Email trouble does not make Stripe retry (the payment is safe), but it is logged and shown in Stripe's delivery details.
  const emailErrors = Array.isArray(result.emailErrors) ? (result.emailErrors as string[]) : []
  if (emailErrors.length) console.error('Order emails failed:', s.id, emailErrors)
  return ok({ received: true, ...(emailErrors.length ? { emailErrors } : {}) })
}
