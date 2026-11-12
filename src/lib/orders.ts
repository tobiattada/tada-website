import { env } from './env'
import { emailIsSetUp, emailOrder, emailQuote } from './order-emails'

export class OrdersNotConfigured extends Error {}

/**
 * Hands an order or quote request on. With the Supabase tracker function set up (ORDER_FUNCTION_URL and
 * ORDER_FUNCTION_SECRET) it goes there, which emails you and updates your tracker. Without it, the website emails
 * you directly through Resend (RESEND_API_KEY and ORDER_FROM_EMAIL). With neither, OrdersNotConfigured is thrown.
 */
export async function sendToOrderFunction(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const url = env('ORDER_FUNCTION_URL')
  const secret = env('ORDER_FUNCTION_SECRET')
  if (!url || !secret) {
    if (!emailIsSetUp()) throw new OrdersNotConfigured('Neither ORDER_FUNCTION_URL nor RESEND_API_KEY is set')
    if (payload.action === 'order') return emailOrder(payload)
    if (payload.action === 'quote') return emailQuote(payload as Record<string, string>)
    throw new Error('Unknown action.')
  }
  // Supabase's gateway wants the project's public key; the shared secret is what actually lets the call in.
  const publicKey = env('SUPABASE_ANON_KEY')
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-order-secret': secret,
      ...(publicKey ? { Authorization: `Bearer ${publicKey}`, apikey: publicKey } : {}),
    },
    body: JSON.stringify(payload),
  })
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) throw new Error(String(json.error ?? `Order function returned ${res.status}`))
  return json
}
