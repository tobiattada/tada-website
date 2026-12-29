import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { BadInput, CHOICE_LABEL, readUpload, saveIntake, summarize, type Intake, type TextChoice } from '../../lib/intake'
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
  const choice = text(body.choice, 10) as TextChoice
  if (!(choice in CHOICE_LABEL)) return json({ error: "Choose how you'd like to handle your text." }, 400)
  // Someone sending their own text is not asked for names or a date (the text has them), unless it needs translating.
  if (choice !== 'own' || body.translate === true) {
    if (!partner1 || !partner2) return json({ error: 'Enter both names.' }, 400)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) return json({ error: 'Enter your wedding date.' }, 400)
  }
  const textName = choice === 'select' ? text(body.text, 120) : ''
  const ownText = choice === 'own' ? text(body.ownText, 20000) : ''
  const ownLink = choice === 'own' ? text(body.ownLink, 400) : ''
  let file: Intake['file'] = null
  try {
    if (choice === 'own') file = readUpload(body.file)
  } catch (err) {
    if (err instanceof BadInput) return json({ error: err.message }, 400)
    throw err
  }
  if (choice === 'select' && !textName) return json({ error: 'Choose a text to continue.' }, 400)
  if (choice === 'own' && !ownText && !ownLink && !file) return json({ error: 'Add your text to continue.' }, 400)

  const q = await quoteOrder(text(body.ketubah, 80), body.size, body.lang, body.opt)
  if (!q) return json({ error: 'That ketubah is no longer available.' }, 400)

  const site = (env('SITE_URL') || new URL(request.url).origin).replace(/\/$/, '')
  const details = [
    q.size ? `Size: ${q.size.label}` : '',
    q.language ? `Text language: ${q.language.label}` : '',
    q.option ? `Personalization: ${q.option.title}` : '',
  ].filter(Boolean)

  const intakeId = crypto.randomUUID()
  try {
    await saveIntake(intakeId, {
      choice,
      ketubah: q.ketubah.slug,
      ketubahTitle: q.ketubah.title,
      language: q.language?.label ?? '',
      email,
      partner1,
      partner2,
      weddingDate,
      textName,
      summary: summarize({ ...body, ownText, answers: body.answers }),
      ownLink,
      file,
      paid: false,
      created: new Date().toISOString(),
    })
  } catch (err) {
    console.error('Could not save the order details:', err)
    return json({ error: "We couldn't save your details. Please try again in a moment." }, 502)
  }

  const back = new URLSearchParams({ k: q.ketubah.slug, size: String(q.sizeIndex), lang: String(q.langIndex), opt: String(q.optIndex), text: choice })

  try {
    const session = await stripePost('/v1/checkout/sessions', {
      mode: 'payment',
      // Shows the "Add promotion code" box. The codes themselves are made in Stripe (Product catalog > Coupons).
      allow_promotion_codes: true,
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
      payment_intent_data: { description: `${q.ketubah.title} — ${[partner1, partner2].filter(Boolean).join(' & ') || email}` },
      metadata: {
        ketubah: q.ketubah.slug,
        ketubah_title: q.ketubah.title,
        size: q.size?.label ?? '',
        language: q.language?.label ?? '',
        personalization: text(q.option?.title),
        partner1,
        partner2,
        wedding_date: weddingDate,
        intake_id: intakeId,
        text_choice: CHOICE_LABEL[choice],
        text_name: textName,
        item_total: String(q.itemTotal),
        shipping_fee: String(q.shippingFee),
      },
      success_url: `${site}/thank-you?paid=1${choice === 'later' ? `&finish=${intakeId}` : ''}`,
      cancel_url: `${site}/checkout?${back}`,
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
