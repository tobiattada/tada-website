import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { OrdersNotConfigured, sendToOrderFunction } from '../../lib/orders'

export const prerender = false

const text = (value: unknown, max = 2000) => String(value ?? '').trim().slice(0, max)
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

// A custom quote request: emailed to you, with a copy confirming it to the sender.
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

  const name = text(body.name, 120)
  const email = text(body.email, 200)
  if (!name) return json({ error: 'Enter your name.' }, 400)
  if (!/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Enter a valid email address.' }, 400)

  try {
    await sendToOrderFunction({
      action: 'quote',
      siteUrl,
      name,
      email,
      weddingDate: text(body.weddingDate, 10),
      ketubah: text(body.ketubah, 80),
      message: text(body.message),
    })
    return json({ ok: true })
  } catch (err) {
    if (err instanceof OrdersNotConfigured) {
      return json({ error: "We can't take requests here yet. Please email us directly." }, 503)
    }
    console.error('Quote request failed:', err)
    return json({ error: 'Something went wrong. Please try again or email us directly.' }, 502)
  }
}
