import { getInvitations, getKetubahs, getPersonalization, reader } from './content'
import type { Ketubah, PersonalizationOption } from './content'
import { DEFAULT_PALETTE, normalizeColor } from './colors'

export interface Snapshot {
  ketubahs: (Ketubah & { options: PersonalizationOption[] })[]
  invitations: { slug: string; title: string; image: string | null; color: string }[]
  shippingFee: number
  shippingCountries: string
  palette: { name: string; hex: string }[]
  standardSizes: { label: string; price: number | null }[]
  standardLanguages: { label: string; price: number | null }[]
}

/** Everything the server-side routes need from the content, gathered in one go. */
export async function buildSnapshot(): Promise<Snapshot> {
  const [list, page, palette, invites] = await Promise.all([
    getKetubahs(),
    reader.singletons.ketubahPage.read(),
    reader.singletons.palette.read(),
    getInvitations(),
  ])
  const ketubahs = await Promise.all(
    list.map(async (k) => ({ ...k, options: [...(await getPersonalization(k)).options] })),
  )
  const colors = (palette?.colors ?? [])
    .filter((c) => c.name || c.hex)
    .map((c) => ({ name: c.name || c.hex, hex: normalizeColor(c.hex) }))
  return {
    ketubahs: JSON.parse(JSON.stringify(ketubahs)),
    invitations: invites.map((i) => ({ slug: i.slug, title: i.title, image: i.cover || i.photos[0] || null, color: i.tileColor })),
    shippingFee: Number(page?.shippingFee) || 0,
    shippingCountries: page?.shippingCountries || 'US',
    palette: colors.length ? colors : DEFAULT_PALETTE,
    standardSizes: (page?.standardSizes ?? []).map((o) => ({ label: o.label, price: o.price ?? null })),
    standardLanguages: (page?.standardLanguages ?? []).map((o) => ({ label: o.label, price: o.price ?? null })),
  }
}
