import type { APIRoute } from 'astro'
import { buildOrderEmails, buildQuoteEmails } from '../../lib/order-emails'
import { loadSnapshot } from '../../lib/snapshot'

export const prerender = false

// Design preview of the emails with sample details. Only works while editing locally (not on the live site).
//   /api/email-preview            the buyer's order confirmation
//   /api/email-preview?which=tobi the order notice sent to you
//   /api/email-preview?which=quote / quote-reply
export const GET: APIRoute = async ({ url }) => {
  if (!import.meta.env.DEV) return new Response('Not found', { status: 404 })
  const snapshot = await loadSnapshot()
  const k = snapshot.ketubahs.find((x) => x.slug === url.searchParams.get('k')) ?? snapshot.ketubahs[0]
  const mail = buildOrderEmails({
    orderId: 'cs_test_a1B2c3',
    email: 'buyer@example.com',
    phone: '+1 555 010 2030',
    total: 325,
    siteUrl: url.origin,
    itemImage: k?.cover || k?.photos?.find(Boolean) || null,
    shipTo: { name: 'Alex and Sam Rivera', line1: '12 Maple Street', city: 'Brooklyn', state: 'NY', postal_code: '11215', country: 'US' },
    details: {
      ketubah: k?.slug ?? '',
      ketubah_title: k?.title ?? 'Wildflower Ketubah',
      size: '18 x 18 in',
      language: 'Hebrew + English',
      personalization: 'Free personalization — names and wedding date',
      partner1: 'Alex',
      partner2: 'Sam',
      wedding_date: '2027-06-14',
      text_notes: 'Please use the second line of the text from our rabbi.',
    },
  })
  const quote = buildQuoteEmails({ name: 'Alex', email: 'alex@example.com', weddingDate: '2027-06-14', ketubah: k?.slug ?? '', message: 'We love the colors.' }, url.origin)
  const which = url.searchParams.get('which')
  const html = which === 'tobi' ? mail.toTobi : which === 'quote' ? quote.toTobi : which === 'quote-reply' ? quote.toSender : mail.toBuyer
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
