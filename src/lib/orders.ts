import { env } from './env'

export class OrdersNotConfigured extends Error {}

/** Hands an order or quote request to the Supabase function that emails you and updates your tracker. */
export async function sendToOrderFunction(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const url = env('ORDER_FUNCTION_URL')
  const secret = env('ORDER_FUNCTION_SECRET')
  if (!url || !secret) throw new OrdersNotConfigured('ORDER_FUNCTION_URL or ORDER_FUNCTION_SECRET is not set')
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
