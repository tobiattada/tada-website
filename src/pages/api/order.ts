import type { APIRoute } from 'astro'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { getKetubahs, getPersonalization } from '../../lib/content'

export const prerender = false

const FILE = 'data/orders.json'

// Demo storage: a local JSON file. In production this becomes a Stripe Checkout session, an email
// from your domain, and a new Ketubah project created in the Freelance Tracker.
export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, string>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Bad request' }, 400)
  }

  const type = body.type === 'order' ? 'order' : 'quote'
  if (!body.email || !/^\S+@\S+\.\S+$/.test(body.email)) return json({ error: 'Enter a valid email.' }, 400)
  if (type === 'quote' && !body.name?.trim()) return json({ error: 'Enter your name.' }, 400)

  const record: Record<string, unknown> = {
    id: randomUUID(),
    type,
    createdAt: new Date().toISOString(),
    ...pick(body, ['name', 'email', 'weddingDate', 'message', 'ketubah', 'partner1', 'partner2', 'language', 'textNotes', 'shipTo', 'sizeLabel']),
  }

  if (type === 'order') {
    // Price comes from the site content, never from the browser.
    const ketubahs = await getKetubahs()
    const k = ketubahs.find((x) => x.slug === body.ketubah)
    if (!k) return json({ error: 'That ketubah is no longer available.' }, 400)
    const size = k.sizes[Number(body.size)] ?? k.sizes[0]
    record.ketubahTitle = k.title
    record.sizeLabel = size?.label ?? ''
    const languageOption = k.languageOptions[Number(body.lang)] ?? k.languageOptions[0]
    record.language = languageOption?.label ?? ''
    const { options } = await getPersonalization(k)
    const option = options[Number(body.opt)] ?? undefined
    record.personalization = option?.title ?? ''
    record.price = (size?.price ?? k.price) + (languageOption?.price ?? 0) + (option?.price ?? 0)
    record.status = 'demo order — no payment taken'
  }

  await mkdir('data', { recursive: true })
  let list: unknown[] = []
  try {
    list = JSON.parse(await readFile(FILE, 'utf8'))
  } catch {
    // first order
  }
  list.unshift(record)
  await writeFile(FILE, JSON.stringify(list, null, 2))
  return json({ ok: true, id: record.id })
}

const pick = (o: Record<string, string>, keys: string[]) =>
  Object.fromEntries(keys.filter((k) => o[k]).map((k) => [k, String(o[k]).slice(0, 4000)]))

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
