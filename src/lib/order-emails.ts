import { env } from './env'

// Order and quote emails sent straight from the website through Resend (used when the Supabase tracker
// function is not set up). They are styled to match the site: cream page, white card, navy text.

const INK = '#303445'
const MUTED = '#5c616d'
const BG = '#f6f1ea'
const CARD = '#ffffff'
const LINE = '#e6dfd3'
const ACCENT = '#ee6a5b'
const DISPLAY = "Impact,'Arial Narrow',Helvetica,Arial,sans-serif"
const MONO = "'SF Mono',Menlo,Consolas,'Courier New',monospace"
const SANS = 'Helvetica,Arial,sans-serif'
const BRAND = 'TADA! Tobi Afran Design and Arts'

const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const usd = (n: number) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`
/** 2027-06-14 becomes June 14, 2027 (anything else is shown as typed). */
const prettyDate = (s?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '')
  if (!m) return s ?? ''
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${months[Number(m[2]) - 1] ?? m[2]} ${Number(m[3])}, ${m[1]}`
}
const br = (s: unknown) => esc(s).replace(/\n/g, '<br>')

const addressText = (a: Record<string, string>) =>
  [a.name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(', '), a.country].filter(Boolean).join('\n')

/** A label / value list in the site's style. */
const rows = (pairs: [string, unknown, boolean?][]) =>
  pairs
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([k, v, bold]) =>
        `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid ${LINE};font:11px ${MONO};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};vertical-align:top">${esc(k)}</td>` +
        `<td align="right" style="padding:10px 0;border-bottom:1px solid ${LINE};font:${bold ? 'bold ' : ''}14px/1.5 ${SANS};color:${INK};vertical-align:top">${br(v)}</td></tr>`,
    )
    .join('')

const label = (text: string) =>
  `<div style="font:11px ${MONO};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};margin:0 0 6px">${esc(text)}</div>`

const heading = (text: string) =>
  `<h1 style="margin:26px 0 10px;font:normal 28px/1.1 ${DISPLAY};letter-spacing:.12em;text-transform:uppercase;text-align:center;color:${INK}">${esc(text)}</h1>`

const button = (href: string, text: string) =>
  `<table role="presentation" align="center" style="margin:22px auto 26px"><tr><td style="border:1px solid ${INK};border-radius:999px">` +
  `<a href="${esc(href)}" style="display:inline-block;padding:12px 26px;font:11px ${MONO};letter-spacing:.2em;text-transform:uppercase;color:${INK};text-decoration:none">${esc(text)}</a></td></tr></table>`

/** The TADA! logo picture (plain text if the site address is not known). */
const logo = (siteUrl: string) =>
  siteUrl
    ? `<a href="${esc(siteUrl)}"><img src="${esc(siteUrl)}/tada-email-logo.png" alt="TADA!" width="128" style="display:inline-block;width:128px;height:auto;border:0"></a>`
    : `<span style="font:34px ${DISPLAY};letter-spacing:.04em;color:${INK}">TADA!</span>`

/** The shared page: cream background, centred white card with the TADA! name on top, a short footer. */
function shell(inner: string, footerLine = 'Questions? Just reply to this email.', siteUrl = '') {
  return (
    `<div style="background:${BG};padding:24px 12px;font-family:${SANS};color:${INK}">` +
    `<table role="presentation" align="center" width="100%" style="max-width:560px;margin:0 auto"><tr><td>` +
    `<div style="background:${CARD};border:1px solid ${LINE};border-radius:14px;overflow:hidden;padding:0 0 4px">` +
    `<div style="text-align:center;padding:26px 0 20px">${logo(siteUrl)}</div>` +
    inner +
    `</div>` +
    `<div style="text-align:center;padding:18px 8px 0;font:12px/1.6 ${SANS};color:${MUTED}">` +
    `<div style="width:34px;height:2px;background:${ACCENT};margin:0 auto 10px"></div>` +
    `${esc(footerLine)}<br>${esc(BRAND)}</div>` +
    `</td></tr></table></div>`
  )
}

const body = (html: string) => `<div style="padding:0 26px">${html}</div>`

export interface OrderMailInput {
  orderId?: string
  email?: string
  phone?: string
  total?: number
  /** Taken off by a discount code, in dollars. */
  discount?: number
  shipTo?: Record<string, string>
  details?: Record<string, string>
  /** The site's web address, for the picture and the button. */
  siteUrl?: string
  /** The path of the purchased ketubah's picture, e.g. /images/ketubahs/x/cover.jpg */
  itemImage?: string | null
}

/** The order emails as HTML (also used for the preview page while designing them). */
export function buildOrderEmails(o: OrderMailInput) {
  const d = (o.details ?? {}) as Record<string, string>
  const shipTo = (o.shipTo ?? {}) as Record<string, string>
  const couple = [d.partner1, d.partner2].filter(Boolean).join(' & ')
  const site = (o.siteUrl ?? '').replace(/\/$/, '')
  const image = o.itemImage ? (/^https?:/.test(o.itemImage) ? o.itemImage : `${site}${o.itemImage}`) : ''
  const itemUrl = d.ketubah && site ? `${site}/ketubahs/${d.ketubah}` : site

  const summary = rows([
    ['Ketubah', d.ketubah_title],
    ['Size', d.size],
    ['Text language', d.language],
    ['Personalization', d.personalization],
    ['Your text', d.text_name || d.text_choice],
    ['Wedding date', prettyDate(d.wedding_date)],
    ['Discount', o.discount ? `-${usd(o.discount)}` : ''],
    ['Total paid', o.total !== undefined ? usd(o.total) : '', true],
  ])
  const picture = image
    ? `<div style="padding:0 26px"><a href="${esc(itemUrl)}"><img src="${esc(image)}" alt="${esc(d.ketubah_title)}" width="506" style="display:block;width:100%;max-width:506px;height:auto;border-radius:10px;border:0"></a></div>`
    : ''

  const toBuyer = shell(
    picture +
      body(
        heading('Thank you for your order') +
          `<p style="margin:0 0 20px;font:15px/1.65 ${SANS};text-align:center;color:${MUTED}">Your order has been received and I'm excited to get started on your ketubah. I'll be in touch soon to go over any details of your text and design.</p>` +
          `<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid ${LINE}">${summary}</table>` +
          (d.finish_link ? `<p style="margin:18px 0 0;font:15px/1.65 ${SANS};text-align:center;color:${MUTED}">When you're ready, choose or send your ketubah text with your private link:</p>${button(d.finish_link, 'Choose your text')}` : '') +
          `<div style="margin:18px 0 0">${label('Shipping to')}<div style="font:14px/1.6 ${SANS};color:${INK}">${br(addressText(shipTo))}</div></div>`,
      ) +
      (itemUrl ? button(itemUrl, 'See your ketubah') : '<div style="height:22px"></div>'),
    undefined,
    site,
  )

  const toTobi = shell(
    picture +
      body(
        heading(`New order: ${d.ketubah_title ?? 'Ketubah'}`) +
          `<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid ${LINE}">${summary}${rows([
            ['Couple', couple],
            ['Email', o.email],
            ['Phone', o.phone],
            ['Text and details', d.text_notes],
            ['Link to their text', d.text_link],
            ['Ship to', addressText(shipTo)],
            ['Stripe order', o.orderId],
          ])}</table>`,
      ) +
      '<div style="height:22px"></div>',
    'Reply to this email to write to the buyer.',
    site,
  )
  return { toBuyer, toTobi, couple }
}

export function buildQuoteEmails(q: Record<string, string>, siteUrl = '') {
  const site = siteUrl.replace(/\/$/, '')
  const toTobi = shell(
    body(
      heading('New quote request') +
        `<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid ${LINE}">${rows([
          ['Name', q.name],
          ['Email', q.email],
          ['Wedding date', q.weddingDate],
          ['Starting from', q.ketubah || 'A custom design'],
          ['Message', q.message],
        ])}</table>`,
    ) + '<div style="height:22px"></div>',
    'Reply to this email to answer them directly.',
    site,
  )
  const toSender = shell(
    body(
      heading('We got your request') +
        `<p style="margin:0 0 22px;font:15px/1.65 ${SANS};text-align:center;color:${MUTED}">Thank you, ${esc(q.name)}. I'll reply within a couple of days with a quote.</p>`,
    ),
    undefined,
    site,
  )
  return { toTobi, toSender }
}

export function emailIsSetUp() {
  return Boolean(env('RESEND_API_KEY') && env('ORDER_FROM_EMAIL'))
}

export type EmailAttachment = { filename: string; content: string }

async function sendEmail(to: string, subject: string, html: string, replyTo?: string, attachments?: EmailAttachment[]) {
  const key = env('RESEND_API_KEY')
  const from = env('ORDER_FROM_EMAIL')
  if (!key || !from) throw new Error('Email is not set up (RESEND_API_KEY or ORDER_FROM_EMAIL missing).')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo || undefined, subject, html, attachments: attachments?.length ? attachments : undefined }),
  })
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { message?: string })?.message || 'Resend rejected the email.')
}

const notifyEmail = () => env('ORDER_NOTIFY_EMAIL') || 'tobi@tadagraphicdesign.com'

export async function emailOrder(o: OrderMailInput & Record<string, unknown>) {
  const d = (o.details ?? {}) as Record<string, string>
  const { toBuyer, toTobi, couple } = buildOrderEmails(o)
  const failures: string[] = []
  const attachments = Array.isArray(o.attachments) ? (o.attachments as EmailAttachment[]) : undefined
  await sendEmail(notifyEmail(), `New ketubah order — ${d.ketubah_title} (${couple})`, toTobi, o.email, attachments).catch((e) => failures.push(e.message))
  if (o.email) await sendEmail(o.email, `Your ketubah order — ${d.ketubah_title}`, toBuyer, notifyEmail()).catch((e) => failures.push(e.message))
  // The payment is already safe in Stripe, so email trouble is reported but does not make Stripe retry.
  return { ok: true, emailErrors: failures }
}

export async function emailQuote(q: Record<string, string> & { attachments?: unknown }) {
  const { toTobi, toSender } = buildQuoteEmails(q, q.siteUrl)
  await sendEmail(notifyEmail(), `Custom quote request — ${q.name}`, toTobi, q.email, Array.isArray(q.attachments) ? (q.attachments as EmailAttachment[]) : undefined)
  await sendEmail(q.email, 'We got your quote request', toSender, notifyEmail()).catch(() => {})
  return { ok: true }
}
