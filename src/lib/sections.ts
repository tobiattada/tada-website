// The site has two sections (Design Work and Weddings) with their own secondary pages, plus a few general pages.
// The menu and footer change with the section the visitor is in.
export type Section = 'design' | 'weddings' | 'general'

export interface NavLink {
  href: string
  label: string
}

export function sectionFor(pathname: string): Section {
  if (/^\/(art|ketubahs|invitations)(\/|$)/.test(pathname)) return 'weddings'
  if (/^\/(design|all-projects|work)(\/|$)/.test(pathname)) return 'design'
  return 'general'
}

export const MENUS: Record<Section, NavLink[]> = {
  design: [
    { href: '/', label: 'Home' },
    { href: '/all-projects', label: 'Design' },
    { href: '/design/services', label: 'Services' },
    { href: '/design/faq', label: 'FAQ' },
    { href: '/about', label: 'About' },
  ],
  weddings: [
    { href: '/', label: 'Home' },
    { href: '/art/ketubahs', label: 'Ketubahs' },
    { href: '/art/invitations', label: 'Invitations' },
    { href: '/art/about', label: 'About the Art' },
    { href: '/art/process', label: 'Process' },
    { href: '/art/faq', label: 'FAQ' },
    { href: '/about', label: 'About' },
  ],
  general: [
    { href: '/', label: 'Home' },
    { href: '/all-projects', label: 'Design' },
    { href: '/art/ketubahs', label: 'Art' },
    { href: '/about', label: 'About' },
  ],
}

/** Older addresses that lead to a page (see the redirects in astro.config.mjs). */
const ALIASES: Record<string, string> = {
  '/art': '/art/ketubahs',
  '/ketubahs': '/art/ketubahs',
  '/weddings': '/art/ketubahs',
  '/invitations': '/art/invitations',
  '/services': '/design/services',
  '/art/ketubah-questionnaire': '/art/ketubah-text-selection',
}

/** The page a link leads to, without any #part, ?query or closing slash. */
const pageOf = (link: string): string => {
  const path = link.trim().replace(/^https?:\/\/(www\.)?tadagraphicdesign\.com/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'
  return ALIASES[path] ?? path
}

export const isHidden = (link: string, hidden: readonly string[]): boolean => hidden.includes(pageOf(link))

/** The page to use in place of a hidden one: the main pages of its section that are on, else the home page. */
export function standIn(path: string, hidden: readonly string[]): string {
  const section = sectionFor(path)
  const mains = section === 'weddings' ? ['/art/ketubahs', '/art/invitations'] : section === 'design' ? ['/all-projects', '/design/services'] : []
  return mains.find((p) => !hidden.includes(p)) ?? '/'
}

/** The link itself, or its stand-in when that page is hidden; null when only the home page is left. */
export function liveLink(link: string, hidden: readonly string[]): string | null {
  if (!isHidden(link, hidden)) return link
  const other = standIn(pageOf(link), hidden)
  return other === '/' ? null : other
}

/** The menu for a section, without the pages that are hidden or empty. */
export function menuFor(section: Section, { hidden, empty }: { hidden: readonly string[]; empty: readonly string[] }): NavLink[] {
  return MENUS[section].flatMap((l) => {
    if (empty.includes(l.href)) return []
    // In the general menu "Design" and "Art" stand for a whole section, so they move on to its next page.
    const href = section === 'general' ? liveLink(l.href, hidden) : isHidden(l.href, hidden) ? null : l.href
    return href ? [{ ...l, href }] : []
  })
}
