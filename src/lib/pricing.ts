import { getKetubahs, getPersonalization, reader } from './content'
import type { Ketubah, PersonalizationOption } from './content'

export interface OrderQuote {
  ketubah: Ketubah
  sizeIndex: number
  size: { label: string; price: number } | undefined
  langIndex: number
  language: { label: string; price: number | null } | undefined
  optIndex: number
  option: PersonalizationOption | undefined
  itemTotal: number
  shippingFee: number
  shippingCountries: string[]
}

const clampIndex = (value: unknown, length: number) =>
  Math.min(Math.max(Math.floor(Number(value)) || 0, 0), Math.max(length - 1, 0))

/** The single source of truth for an order's price: built from the site content, never from the browser. */
export async function quoteOrder(
  slug: string | null | undefined,
  size: unknown,
  lang: unknown,
  opt: unknown,
): Promise<OrderQuote | null> {
  const ketubah = (await getKetubahs()).find((k) => k.slug === slug)
  if (!ketubah) return null
  const { options } = await getPersonalization(ketubah)
  const page = await reader.singletons.ketubahPage.read()

  const sizeIndex = clampIndex(size, ketubah.sizes.length)
  const langIndex = clampIndex(lang, ketubah.languageOptions.length)
  const optIndex = clampIndex(opt, options.length)
  const sizeChoice = ketubah.sizes[sizeIndex]
  const language = ketubah.languageOptions[langIndex]
  const option = options[optIndex]

  return {
    ketubah,
    sizeIndex,
    size: sizeChoice,
    langIndex,
    language,
    optIndex,
    option,
    itemTotal: (sizeChoice?.price ?? ketubah.price) + (language?.price ?? 0) + (option?.price ?? 0),
    shippingFee: Math.max(Number(page?.shippingFee) || 0, 0),
    shippingCountries: (page?.shippingCountries || 'US')
      .split(/[\s,]+/)
      .map((c) => c.trim().toUpperCase())
      .filter((c) => /^[A-Z]{2}$/.test(c)),
  }
}
