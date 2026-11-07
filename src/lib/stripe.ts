import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from './env'

const apiBase = () => env('STRIPE_API_BASE') || 'https://api.stripe.com'

function flatten(value: unknown, key: string, out: [string, string][]) {
  if (value === undefined || value === null || value === '') return
  if (Array.isArray(value)) value.forEach((v, i) => flatten(v, `${key}[${i}]`, out))
  else if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) flatten(v, key ? `${key}[${k}]` : k, out)
  } else out.push([key, String(value)])
}

export class StripeNotConfigured extends Error {}

/** Calls Stripe's REST API (form encoded, as Stripe expects). */
export async function stripePost(path: string, params: Record<string, unknown>) {
  const key = env('STRIPE_SECRET_KEY')
  if (!key) throw new StripeNotConfigured('STRIPE_SECRET_KEY is not set')
  const pairs: [string, string][] = []
  flatten(params, '', pairs)
  const res = await fetch(`${apiBase()}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(pairs),
  })
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & Record<string, unknown>
  if (!res.ok) throw new Error(json.error?.message || `Stripe returned ${res.status}`)
  return json
}

/** Checks a webhook really came from Stripe (signed with your webhook secret) and is recent. */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSeconds = 300) {
  if (!header) return false
  const parts = Object.fromEntries(
    header.split(',').map((p) => {
      const i = p.indexOf('=')
      return [p.slice(0, i), p.slice(i + 1)]
    }),
  )
  const timestamp = Number(parts.t)
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')
  const given = header
    .split(',')
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3))
  return given.some((sig) => {
    const a = Buffer.from(sig, 'hex')
    const b = Buffer.from(expected, 'hex')
    return a.length === b.length && timingSafeEqual(a, b)
  })
}
