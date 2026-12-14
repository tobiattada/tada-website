import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { loadIntake } from '../../lib/intake'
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
  const partner1He = text(body.partner1He, 120)
  const partner2He = text(body.partner2He, 120)
  const parents1 = text(body.parents1, 300)
  const parents2 = text(body.parents2, 300)
  const ceremonyTime = text(body.ceremonyTime, 10)

  // The answers as readable lines: [{ question, answer }]
  const answers = Array.isArray(body.answers) ? body.answers.slice(0, 30) : []
  const lines = answers
    .map((a) => {
      const row = a as Record<string, unknown>
      return `${text(row.question, 200)}: ${text(row.answer, 300)}`
    })
    .filter((l) => l.length > 2)

  // Their own text, pasted and/or attached as a file (PDF, Word, text, rich text; sent as base64 and capped at about 4 MB).
  const ownText = text(body.ownText, 20000)
  const ownLink = text(body.ownLink, 1000)
  const attachments: { filename: string; content: string }[] = []
  const file = body.file as Record<string, unknown> | undefined
  if (file && typeof file === 'object') {
    const filename = text(file.name, 120).replace(/[^\w.\- ()]/g, '_')
    const content = text(file.data, 6_000_000)
    if (!/\.(pdf|docx?|txt|rtf|odt)$/i.test(filename)) return json({ error: 'Attach a PDF or Word file.' }, 400)
    if (!/^[A-Za-z0-9+/=]+$/.test(content) || content.length < 4) return json({ error: 'That file could not be read. Try attaching it again.' }, 400)
    attachments.push({ filename, content })
  }

  // Someone sending their own text only needs an email (names too if it needs translating); everyone else gives both names.
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Enter a valid email address.' }, 400)
  const sendingOwn = Boolean(ownText || ownLink || attachments.length)
  if ((!sendingOwn || body.translate === true) && (!partner1 || !partner2)) return json({ error: 'Enter both names.' }, 400)

  // Sent from the private link after ordering: say which order it belongs to.
  const order = body.orderRef ? await loadIntake(text(body.orderRef, 40)).catch(() => null) : null

  const message = [
    order?.paid ? `KETUBAH TEXT FOR A PAID ORDER: ${order.ketubahTitle}, ${order.partner1} & ${order.partner2} (${order.email})` : 'KETUBAH QUESTIONNAIRE',
    '',
    ...lines,
    '',
    partner1 && partner2 ? `Partner one: ${partner1}${partner1He ? ` (${partner1He})` : ''}` : partner1 ? `Name: ${partner1}` : '',
    parents1 ? `Partner one parents: ${parents1}` : '',
    partner1 && partner2 ? `Partner two: ${partner2}${partner2He ? ` (${partner2He})` : ''}` : '',
    parents2 ? `Partner two parents: ${parents2}` : '',
    ceremonyTime ? `Ceremony time: ${ceremonyTime}` : '',
    partner1 && partner2 ? `City and State: ${text(body.venue, 200) || 'Not given'}` : '',
    '',
    text(body.notes) ? `Notes:\n${text(body.notes)}` : '',
    ownText ? `\nTheir own text:\n${ownText}` : '',
    ownLink ? `\nLink to their text: ${ownLink}` : '',
    attachments.length ? `\nAttached file: ${attachments[0].filename}` : '',
  ]
    .join('\n')
    .trim()

  try {
    await sendToOrderFunction({
      action: 'quote',
      siteUrl,
      name: partner1 && partner2 ? `${partner1} and ${partner2}` : email,
      email,
      weddingDate: text(body.weddingDate, 10),
      ketubah: text(body.text, 120),
      message,
      attachments,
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
