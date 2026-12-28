// The "Font and style" choices offered in the admin's text editors, shared by the editor (live preview) and the site.
export const TEXT_FONTS = {
  display: { label: 'Bebas Neue (headings)', css: "'Bebas Neue', 'Helvetica Neue', Arial, sans-serif" },
  sans: { label: 'Suisse (body text)', css: "'Suisse', 'Helvetica Neue', Helvetica, Arial, sans-serif" },
  mono: { label: 'Suisse Mono (typewriter)', css: "'Suisse Mono', ui-monospace, 'SF Mono', Menlo, monospace" },
} as const

// Relative to the surrounding text, so they scale down on phones along with it.
export const TEXT_SIZES = {
  small: { label: 'Small', css: '0.8em' },
  large: { label: 'Large', css: '1.3em' },
  xlarge: { label: 'Extra large', css: '1.7em' },
  huge: { label: 'Huge', css: '2.3em' },
} as const

export const TEXT_SPACING = {
  normal: { label: 'Normal', css: 'normal' },
  wide: { label: 'Wide', css: '0.1em' },
  wider: { label: 'Extra wide', css: '0.2em' },
} as const

export const TEXT_CASE = {
  none: { label: 'As typed', css: 'none' },
  uppercase: { label: 'ALL CAPITALS', css: 'uppercase' },
} as const

const pick = (list: Record<string, { css: string }>, value: unknown): string | undefined =>
  typeof value === 'string' && Object.hasOwn(list, value) ? list[value].css : undefined

/** The CSS for a styled piece of text. Anything that is not one of the choices above is ignored. */
export function textStyleCss(v: Record<string, unknown>): Record<string, string> {
  const css: Record<string, string | undefined> = {
    fontFamily: pick(TEXT_FONTS, v.font),
    fontSize: pick(TEXT_SIZES, v.size),
    lineHeight: pick(TEXT_SIZES, v.size) && '1.25',
    letterSpacing: pick(TEXT_SPACING, v.spacing),
    textTransform: pick(TEXT_CASE, v.letters),
    color: typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : undefined,
  }
  return Object.fromEntries(Object.entries(css).filter((e): e is [string, string] => Boolean(e[1])))
}

/** The same as a style="" value. */
export const textStyleAttr = (v: Record<string, unknown>): string =>
  Object.entries(textStyleCss(v))
    .map(([k, value]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${value}`)
    .join(';')
