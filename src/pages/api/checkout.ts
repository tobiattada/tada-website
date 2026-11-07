import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { quoteOrder } from '../../lib/pricing'
import { StripeNotConfigured, stripePost } from '../../lib/stripe'

export const prerender = false

const text = (value: unknown, max = 480) => String(value ?? '').trim().slice(0, max)
const cents = (dollars: number) => Math.round(dollars * 100)
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

// Builds a Stripe Checkout page for one ketubah. The price is rebuilt here from the site content,
// so nothing the browser sends can change what is charged.
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }

  const email = text(body.email, 200)
  const partner1 = text(body.partner1, 120)
  const partner2 = text(body.partner2, 120)
  const weddingDate = text(body.weddingDate, 10)
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Enter a valid email address.' }, 400)
  if (!partner1 || !partner2) return json({ error: 'Enter both names.' }, 400)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) return json({ error: 'Enter your wedding date.' }, 400)

  const q = await quoteOrder(text(body.ketubah, 80), body.size, body.lang, body.opt)
  if (!q) return json({ error: 'That ketubah is no longer available.' }, 400)

  const site = (env('SITE_URL') || new URL(request.url).origin).replace(/\/$/, '')
  const details = [
    q.size ? `Size: ${q.size.label}` : '',
    q.language ? `Text language: ${q.language.label}` : '',
    q.option ? `Personalization: ${q.option.title}` : '',
  ].filter(Boolean)

  try {
    const session = await stripePost('/v1/checkout/sessions', {
      mode: 'payment',
      customer_email: email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: cents(q.itemTotal),
            product_data: { name: `${q.ketubah.title} Ketubah`, description: details.join(' · ') || undefined },
          },
        },
      ],
      shipping_address_collection: { allowed_countries: q.shippingCountries.length ? q.shippingCountries : ['US'] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            display_name: 'Shipping',
            fixed_amount: { amount: cents(q.shippingFee), currency: 'usd' },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      automatic_tax: env('STRIPE_AUTOMATIC_TAX') === 'true' ? { enabled: true } : undefined,
      payment_intent_data: { description: `${q.ketubah.title} — ${partner1} & ${partner2}` },
      metadata: {
        ketubah: q.ketubah.slug,
        ketubah_title: q.ketubah.title,
        size: q.size?.label ?? '',
        language: q.language?.label ?? '',
        personalization: text(q.option?.title),
        partner1,
        partner2,
        wedding_date: weddingDate,
        text_notes: text(body.textNotes),
        text_link: text(body.textLink, 300),
        item_total: String(q.itemTotal),
        shipping_fee: String(q.shippingFee),
      },
      success_url: `${site}/thank-you?paid=1`,
      cancel_url: `${site}/ketubahs/${q.ketubah.slug}`,
    })
    return json({ url: session.url })
  } catch (err) {
    if (err instanceof StripeNotConfigured) {
      return json({ error: "Online payments aren't switched on yet. Please email us to place your order." }, 503)
    }
    console.error('Stripe checkout failed:', err)
    return json({ error: "We couldn't start the payment page. Please try again in a moment." }, 502)
  }
}
