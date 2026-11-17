import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { OrdersNotConfigured, sendToOrderFunction } from '../../lib/orders'

export const prerender = false

const text = (value: unknown, max = 2000) => String(value ?? '').trim().slice(0, max)
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

// The ketubah questionnaire: every answer is emailed to you (and a copy to the sender) like a quote request.
export const POST: APIRoute = async ({ request }) => {
  const siteUrl = (env('SITE_URL') || new URL(request.url).origin).replace(/\/$/, '')
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request.' }, 400)
  }

  // A hidden field real visitors never fill in; bots do. Pretend it worked.
  if (text(body.website)) return json({ ok: true })

  const partner1 = text(body.partner1, 120)
  const partner2 = text(body.partner2, 120)
  const email = text(body.email, 200)
  if (!partner1 || !partner2) return json({ error: 'Enter both names.' }, 400)
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Enter a valid email address.' }, 400)

  // The answers as readable lines: [{ question, answer }]
  const answers = Array.isArray(body.answers) ? body.answers.slice(0, 30) : []
  const lines = answers
    .map((a) => {
      const row = a as Record<string, unknown>
      return `${text(row.question, 200)}: ${text(row.answer, 300)}`
    })
    .filter((l) => l.length > 2)

  const message = [
    'KETUBAH QUESTIONNAIRE',
    '',
    ...lines,
    '',
    `Partners: ${partner1} and ${partner2}`,
    `Venue and city: ${text(body.venue, 200) || 'Not given'}`,
    '',
    text(body.notes) ? `Notes:\n${text(body.notes)}` : '',
  ]
    .join('\n')
    .trim()

  try {
    await sendToOrderFunction({
      action: 'quote',
      siteUrl,
      name: `${partner1} and ${partner2}`,
      email,
      weddingDate: text(body.weddingDate, 10),
      ketubah: text(body.text, 120),
      message,
    })
    return json({ ok: true })
  } catch (err) {
    if (err instanceof OrdersNotConfigured) {
      return json({ error: "We can't take requests here yet. Please email us directly." }, 503)
    }
    console.error('Questionnaire failed:', err)
    return json({ error: 'Something went wrong. Please try again or email us directly.' }, 502)
  }
}
