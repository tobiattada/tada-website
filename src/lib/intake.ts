// What a couple tells us while buying a ketubah. It is saved before payment (Stripe only holds short notes)
// and picked up again when the payment comes through.
import { env as cloudflareEnv } from 'cloudflare:workers'

export type TextChoice = 'select' | 'own' | 'later'
export const CHOICE_LABEL: Record<TextChoice, string> = {
  select: 'Chose a text from the list',
  own: 'Sending their own text',
  later: 'Will choose the text after ordering',
}

export interface Intake {
  choice: TextChoice
  ketubah: string
  ketubahTitle: string
  language: string
  email: string
  partner1: string
  partner2: string
  weddingDate: string
  textName: string
  /** Everything they filled in, as readable text. */
  summary: string
  ownLink: string
  file: { filename: string; content: string } | null
  paid: boolean
  created: string
}

const text = (value: unknown, max = 2000) => String(value ?? '').trim().slice(0, max)

export class BadInput extends Error {}

/** A PDF, Word or text file sent as base64, capped at about 4 MB. */
export function readUpload(value: unknown): { filename: string; content: string } | null {
  const file = value as Record<string, unknown> | undefined | null
  if (!file || typeof file !== 'object') return null
  const filename = text(file.name, 120).replace(/[^\w.\- ()]/g, '_')
  const content = String(file.data ?? '')
  if (content.length > 6_000_000) throw new BadInput('That file is over 4 MB. Please send a smaller one or paste the text.')
  if (!/\.(pdf|docx?|txt|rtf|odt)$/i.test(filename)) throw new BadInput('Attach a PDF or Word file.')
  if (!/^[A-Za-z0-9+/=]{4,}$/.test(content)) throw new BadInput('That file could not be read. Try attaching it again.')
  return { filename, content }
}

/** The answers and details as lines for the email and the tracker. */
export function summarize(body: Record<string, unknown>): string {
  const answers = Array.isArray(body.answers) ? body.answers.slice(0, 30) : []
  const lines = answers
    .map((a) => {
      const row = a as Record<string, unknown>
      return text(row.answer, 300) ? `${text(row.question, 200)}: ${text(row.answer, 300)}` : ''
    })
    .filter(Boolean)
  const person = (name: unknown, he: unknown) => (text(name, 120) ? `${text(name, 120)}${text(he, 120) ? ` (${text(he, 120)})` : ''}` : '')
  return [
    ...lines,
    person(body.partner1, body.partner1He) && `Partner one: ${person(body.partner1, body.partner1He)}`,
    text(body.parents1, 300) && `Partner one parents: ${text(body.parents1, 300)}`,
    person(body.partner2, body.partner2He) && `Partner two: ${person(body.partner2, body.partner2He)}`,
    text(body.parents2, 300) && `Partner two parents: ${text(body.parents2, 300)}`,
    text(body.ceremonyTime, 10) && `Ceremony time: ${text(body.ceremonyTime, 10)}`,
    text(body.venue, 200) && `City and State: ${text(body.venue, 200)}`,
    text(body.notes) && `\nNotes:\n${text(body.notes)}`,
    text(body.ownText, 20000) && `\nTheir own text:\n${text(body.ownText, 20000)}`,
  ]
    .filter(Boolean)
    .join('\n')
}

interface Store {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

// Running locally there is no Cloudflare storage, so answers are held in memory while the server runs.
const memory = new Map<string, string>()
function store(): Store {
  const kv = (cloudflareEnv as { INTAKE?: Store }).INTAKE
  if (kv) return kv
  if (!import.meta.env.DEV) throw new Error('The order storage (INTAKE) is not available.')
  return { get: async (k) => memory.get(k) ?? null, put: async (k, v) => void memory.set(k, v) }
}

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function loadIntake(id: string | null | undefined): Promise<Intake | null> {
  if (!id || !ID.test(id)) return null
  const raw = await store().get(id)
  return raw ? (JSON.parse(raw) as Intake) : null
}

/** Unpaid answers are dropped after 60 days; paid ones are kept. */
export async function saveIntake(id: string, intake: Intake): Promise<void> {
  await store().put(id, JSON.stringify(intake), intake.paid ? undefined : { expirationTtl: 60 * 60 * 24 * 60 })
}
