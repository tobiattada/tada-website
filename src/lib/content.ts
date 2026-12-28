import { createReader } from '@keystatic/core/reader'
import Markdoc, { type Config as MarkdocConfig } from '@markdoc/markdoc'
import keystaticConfig from '../../keystatic.config'
import { standIn } from './sections'
import { textStyleAttr } from './textStyle'

// astro.config.mjs records the project folder; while building for Cloudflare the working folder is not it.
export const reader = createReader(process.env.TADA_ROOT || process.cwd(), keystaticConfig)

export interface Project {
  slug: string
  title: string
  /** The category names joined as "Branding + Website", for display. */
  category: string
  categories: { slug: string; name: string }[]
  tileColor: string
  accent: string
  cover: string | null
  headline: string
  description: string
  industriesLabel?: string
  industries: string
  servicesLabel?: string
  services: readonly string[]
  website: string | null
  published: boolean
  /** Gaps and rounded corners between the images on the project page (default on). */
  spacedGrid?: boolean
  layout: readonly LayoutRow[]
}

export interface Slot {
  image: string | null
  background: string
  fill: boolean
}
export type LayoutRow =
  | { discriminant: 'single'; value: Slot }
  | { discriminant: 'double'; value: { left: Slot; right: Slot } }

/** Every project (including hidden ones): the home-page order first, then the rest by name. */
export async function getAllProjects(): Promise<Project[]> {
  const [all, home, cats] = await Promise.all([
    reader.collections.projects.all(),
    reader.singletons.homepage.read(),
    reader.collections.categories.all(),
  ])
  const names = new Map(cats.map(({ slug, entry }) => [slug, entry.name as unknown as string]))
  const projects: Project[] = all.map(({ slug, entry }) => {
    const { categories, ...rest } = entry
    const list = (categories ?? [])
      .filter((s): s is string => Boolean(s) && names.has(s as string))
      .map((s) => ({ slug: s, name: names.get(s)! }))
    return {
      slug,
      ...rest,
      title: entry.title as unknown as string,
      categories: list,
      category: list.map((c) => c.name).join(' + '),
      layout: (entry.layout ?? []) as unknown as LayoutRow[],
    }
  })
  const featured = (home?.featured ?? []).filter((s): s is string => Boolean(s))
  const more = (home?.more ?? []).filter((s): s is string => Boolean(s))
  const rank = (p: Project) => {
    const f = featured.indexOf(p.slug)
    if (f !== -1) return f
    const m = more.indexOf(p.slug)
    return m !== -1 ? 1000 + m : Number.MAX_SAFE_INTEGER
  }
  return projects.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
}

/** Published projects only, for the public site. */
export async function getProjects(): Promise<Project[]> {
  return (await getAllProjects()).filter((p) => p.published)
}

export async function getFeaturedProjects() {
  const [projects, home] = await Promise.all([getProjects(), reader.singletons.homepage.read()])
  const featured = new Set((home?.featured ?? []).filter(Boolean))
  return {
    featured: projects.filter((p) => featured.has(p.slug)),
    more: projects.filter((p) => !featured.has(p.slug)),
  }
}

export interface Ketubah {
  slug: string
  title: string
  price: number
  sizes: readonly { label: string; price: number }[]
  languageOptions: readonly { label: string; price: number | null }[]
  tileColor: string
  cover?: string | null
  photos: readonly (string | null)[]
  description: string
  leadTime: string
  buttons?: readonly { label: string; link: string }[]
  personalization: readonly PersonalizationOption[]
}

export interface PersonalizationOption {
  title: string
  badge: string
  description: string
  price: number | null
  preselected: boolean
}

/** The ketubah's own personalization options, or the standard ones from the shop page. */
export async function getPersonalization(k: Pick<Ketubah, 'personalization'>) {
  const page = await reader.singletons.ketubahPage.read()
  const options = (k.personalization?.length ? k.personalization : page?.personalization ?? []) as readonly PersonalizationOption[]
  return { heading: page?.personalizationHeading ?? '', options }
}

/** Ketubahs that are available, in the order set on the shop page. */
export async function getKetubahs(): Promise<Ketubah[]> {
  const [all, page] = await Promise.all([
    reader.collections.ketubahs.all(),
    reader.singletons.ketubahPage.read(),
  ])
  const order = (page?.order ?? []).filter((s): s is string => Boolean(s))
  const rank = (k: Ketubah) => {
    const i = order.indexOf(k.slug)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  // A ketubah with its own sizes / languages uses those; otherwise it gets the standard ones from the shop page.
  const standardSizes = (page?.standardSizes ?? []).map((s) => ({ label: s.label, price: s.price ?? 0 }))
  const standardLanguages = (page?.standardLanguages ?? []).map((l) => ({ label: l.label, price: l.price ?? null }))
  return all
    .filter(({ entry }) => entry.available)
    .map(({ slug, entry }) => {
      const own = (entry.sizes ?? []).filter((s) => typeof s.price === 'number').map((s) => ({ label: s.label, price: s.price as number }))
      const sizes = own.length ? own : standardSizes
      const languageOptions = entry.languageOptions?.length
        ? entry.languageOptions.map((l) => ({ label: l.label, price: l.price ?? null }))
        : standardLanguages
      return {
        slug,
        ...entry,
        title: entry.title as unknown as string,
        sizes,
        languageOptions,
        price: sizes.length ? Math.min(...sizes.map((s) => s.price)) : (entry.price ?? 0),
      }
    })
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
}

export interface Invitation {
  slug: string
  title: string
  /** Optional starting price; shown as "From $X" when set. */
  price: number | null
  tileColor: string
  cover?: string | null
  photos: readonly (string | null)[]
  description: string
  leadTime: string
  buttons?: readonly { label: string; link: string }[]
}

/** Invitations that are available, in the order set on the invitations page. */
export async function getInvitations(): Promise<Invitation[]> {
  const [all, page] = await Promise.all([
    reader.collections.invitations.all(),
    reader.singletons.invitationsPage.read(),
  ])
  const order = (page?.order ?? []).filter((s): s is string => Boolean(s))
  const rank = (k: { slug: string }) => {
    const i = order.indexOf(k.slug)
    return i === -1 ? Number.MAX_SAFE_INTEGER : i
  }
  return all
    .filter(({ entry }) => entry.available)
    .map(({ slug, entry }) => ({ slug, ...entry, title: entry.title as unknown as string, price: entry.price ?? null }))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
}

export async function getSite() {
  const site = await reader.singletons.site.read()
  return {
    logo: site?.logo || '/tada-logo.svg',
    logoHover: site?.logoHover || '/tada-type.svg',
    favicon: site?.favicon || '/tada-logo.svg',
    email: site?.email || 'tobi@tadagraphicdesign.com',
    instagram: site?.instagram || '',
    linkedin: site?.linkedin || '',
    facebook: site?.facebook || '',
  }
}

/** The contact section shown at the bottom of every page (Pages > Contact section). */
export async function getContact() {
  const [c, site] = await Promise.all([reader.singletons.contactSection.read(), getSite()])
  return {
    heading: c?.heading ?? '',
    line: await richHtml(c?.line),
    email: c?.email || site.email,
  }
}

/** The site-wide colours set in the admin (Settings > Site colours). */
export async function getSiteColors() {
  const c = await reader.singletons.siteColors.read()
  return { accent: c?.accent || '#17a8a4', background: c?.background || '#f6f1ea' }
}

/** '**dark**' becomes <strong> and '*highlight*' becomes <em> (everything else is escaped). */
export function headlineHtml(text: string): string {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return esc.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
}

export const paragraphs = (text: string | undefined | null) =>
  (text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

// Words given a font, size or colour in the admin become a styled <span>.
const MARKDOC: MarkdocConfig = {
  tags: {
    textStyle: {
      transform(node, config) {
        const style = textStyleAttr(node.attributes)
        return new Markdoc.Tag('span', style ? { style } : {}, node.transformChildren(config))
      },
    },
  },
}

/** Turns a rich text (Markdoc) field from the admin into HTML; '' when it is empty. */
export async function richHtml(body: (() => Promise<{ node: unknown }>) | { node: unknown } | undefined | null): Promise<string> {
  if (!body) return ''
  // Text inside a list arrives ready; a page's main text is loaded when asked for.
  const { node } = typeof body === 'function' ? await body() : body
  const tree = Markdoc.transform(node as Parameters<typeof Markdoc.transform>[0], MARKDOC)
  // Markdoc wraps everything in an <article>, even when there is no text; only the text itself is wanted.
  return Markdoc.renderers.html(tree).trim().replace(/^<article>|<\/article>$/g, '').trim()
}

export { usd } from './format'

export interface PageInfo {
  /** Pages switched off in the admin with "Show this page". */
  hidden: string[]
  /** Pages with nothing on them yet: reachable, but left out of the menus. */
  empty: string[]
}

/** Which pages are switched off or still empty. */
export async function getPageInfo(): Promise<PageInfo> {
  const s = reader.singletons
  const [work, services, dFaq, art, wAbout, wProcess, wFaq, texts, about] = await Promise.all([
    s.homepage.read(),
    s.services.read(),
    s.designFaq.read(),
    s.weddingsPage.read(),
    s.weddingsAbout.read(),
    s.weddingsProcess.read(),
    s.weddingsFaq.read(),
    s.ketubahQuestionnaire.read(),
    s.about.read(),
  ])
  // On Cloudflare the server-side pages (checkout) have no content files, so they use the copy built with the site.
  if (!import.meta.env.DEV && !work && !art) {
    const { loadSnapshot } = await import('./snapshot')
    return (await loadSnapshot()).pages
  }
  const shown: Record<string, boolean | undefined> = {
    '/all-projects': work?.show,
    '/design/services': services?.show,
    '/design/faq': dFaq?.show,
    '/art/ketubahs': art?.ketubahsShow,
    '/art/invitations': art?.invitationsShow,
    '/art/about': wAbout?.show,
    '/art/process': wProcess?.show,
    '/art/faq': wFaq?.show,
    '/art/ketubah-text-selection': texts?.show,
    '/about': about?.show,
  }
  const filled: Record<string, boolean> = {
    '/design/faq': (dFaq?.items?.length ?? 0) > 0,
    '/art/about': Boolean(await richHtml(wAbout?.body)),
    '/art/process': (wProcess?.steps?.length ?? 0) > 0,
    '/art/faq': (wFaq?.items?.length ?? 0) > 0,
  }
  return {
    hidden: Object.keys(shown).filter((p) => shown[p] === false),
    empty: Object.keys(filled).filter((p) => !filled[p]),
  }
}

/** False for pages that should not be in the menus (switched off, or nothing on them yet). */
export async function getPageStatus(): Promise<Record<string, boolean>> {
  const { hidden, empty } = await getPageInfo()
  return Object.fromEntries([...hidden, ...empty].map((p) => [p, false]))
}

/** Where to send visitors of a page that is switched off, or null when the page is on. */
export async function hiddenPageRedirect(path: string): Promise<string | null> {
  const { hidden } = await getPageInfo()
  return hidden.includes(path) ? standIn(path, hidden) : null
}
