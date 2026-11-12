import { env } from './env'

// Order and quote emails sent straight from the website through Resend (used when the Supabase tracker
// function is not set up). The wording matches the tracker function's emails.

const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const usd = (n: number) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

const rows = (pairs: [string, unknown][]) =>
  pairs
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 14px 4px 0;color:#666;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('')

const wrap = (inner: string) =>
  `<div style="font-family:Helvetica,Arial,sans-serif;color:#222;max-width:560px;line-height:1.5">${inner}</div>`

const addressText = (a: Record<string, string>) =>
  [a.name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(', '), a.country].filter(Boolean).join('\n')

export function emailIsSetUp() {
  return Boolean(env('RESEND_API_KEY') && env('ORDER_FROM_EMAIL'))
}

async function sendEmail(to: string, subject: string, html: string, replyTo?: string) {
  const key = env('RESEND_API_KEY')
  const from = env('ORDER_FROM_EMAIL')
  if (!key || !from) throw new Error('Email is not set up (RESEND_API_KEY or ORDER_FROM_EMAIL missing).')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo || undefined, subject, html }),
  })
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { message?: string })?.message || 'Resend rejected the email.')
}

const notifyEmail = () => env('ORDER_NOTIFY_EMAIL') || 'tobi@tadagraphicdesign.com'

export async function emailOrder(o: Record<string, any>) {
  const d = (o.details ?? {}) as Record<string, string>
  const shipTo = (o.shipTo ?? {}) as Record<string, string>
  const couple = `${d.partner1 ?? ''} & ${d.partner2 ?? ''}`.trim()
  const summary = rows([
    ['Ketubah', d.ketubah_title],
    ['Size', d.size],
    ['Text language', d.language],
    ['Personalization', d.personalization],
    ['Wedding date', d.wedding_date],
    ['Total paid', usd(o.total)],
  ])
  const toBuyer = wrap(`
    <h2 style="margin:0 0 12px">Thank you for your order</h2>
    <p>Your payment went through, and we've started on your ketubah. We'll be in touch soon to go over the details${d.text_link ? '' : ' of your text'}.</p>
    <table style="border-collapse:collapse;margin:16px 0">${summary}</table>
    <p><b>Shipping to</b><br>${esc(addressText(shipTo)).replace(/\n/g, '<br>')}</p>
    <p>If anything looks off, just reply to this email.</p>
    <p style="color:#777">TADA! Tobi Afran Design Associates</p>`)
  const toTobi = wrap(`
    <h2 style="margin:0 0 12px">New ketubah order: ${esc(d.ketubah_title)}</h2>
    <table style="border-collapse:collapse;margin:0 0 16px">${summary}${rows([
      ['Couple', couple],
      ['Email', o.email],
      ['Phone', o.phone],
      ['Text and details', d.text_notes],
      ['Link to their text', d.text_link],
      ['Ship to', addressText(shipTo)],
      ['Stripe order', o.orderId],
    ])}</table>`)
  const failures: string[] = []
  await sendEmail(notifyEmail(), `New ketubah order — ${d.ketubah_title} (${couple})`, toTobi, o.email).catch((e) => failures.push(e.message))
  if (o.email) await sendEmail(o.email, `Your ketubah order — ${d.ketubah_title}`, toBuyer, notifyEmail()).catch((e) => failures.push(e.message))
  // The payment is already safe in Stripe, so email trouble is reported but does not make Stripe retry.
  return { ok: true, emailErrors: failures }
}

export async function emailQuote(q: Record<string, string>) {
  const toTobi = wrap(`
    <h2 style="margin:0 0 12px">New custom quote request</h2>
    <table style="border-collapse:collapse">${rows([
      ['Name', q.name],
      ['Email', q.email],
      ['Wedding date', q.weddingDate],
      ['Starting from', q.ketubah || 'A custom design'],
      ['Message', q.message],
    ])}</table>
    <p>Reply to this email to answer them directly.</p>`)
  const toSender = wrap(`
    <h2 style="margin:0 0 12px">We got your request</h2>
    <p>Thank you, ${esc(q.name)}. We'll reply within a couple of days with a quote.</p>
    <p style="color:#777">TADA! Tobi Afran Design Associates</p>`)
  await sendEmail(notifyEmail(), `Custom quote request — ${q.name}`, toTobi, q.email)
  await sendEmail(q.email, 'We got your quote request', toSender, notifyEmail()).catch(() => {})
  return { ok: true }
}
