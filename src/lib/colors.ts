// Starting palette. The live palette is edited in the admin (Settings → Colour palette) and
// served at /api/palette; these are the fallback and the names older content used.
export const COLORS = {
  purple: { label: 'Purple', hex: '#a3318f' },
  navy: { label: 'Navy', hex: '#2f3e63' },
  mint: { label: 'Mint', hex: '#a9d6c9' },
  yellow: { label: 'Yellow', hex: '#f7d46b' },
  teal: { label: 'Teal', hex: '#17a8a4' },
  coral: { label: 'Coral', hex: '#ee6a5b' },
  sky: { label: 'Sky', hex: '#8fc3e8' },
  blush: { label: 'Blush', hex: '#f0c9c4' },
  sage: { label: 'Sage', hex: '#8a9a7b' },
  charcoal: { label: 'Charcoal', hex: '#303445' },
} as const

export const DEFAULT_PALETTE = Object.values(COLORS).map((c) => ({ name: c.label, hex: c.hex }))

const HEX = /^#[0-9a-f]{6}$/i

/** Any stored colour (a '#rrggbb' value, or an older colour name) as '#rrggbb'. */
export function normalizeColor(value: unknown, fallback: string = COLORS.charcoal.hex): string {
  if (typeof value !== 'string') return fallback
  if (HEX.test(value)) return value.toLowerCase()
  return (COLORS as Record<string, { hex: string }>)[value]?.hex ?? fallback
}

export const hexFor = (value: string | null | undefined): string => normalizeColor(value)

/** Background for an image panel; 'none' (or empty) leaves it transparent. */
export const panelBg = (value: string | null | undefined): string =>
  !value || value === 'none' ? 'transparent' : normalizeColor(value)
