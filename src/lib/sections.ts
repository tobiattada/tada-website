// The site has two sections (Design Work and Weddings) with their own secondary pages, plus a few general pages.
// The menu and footer change with the section the visitor is in.
export type Section = 'design' | 'weddings' | 'general'

export interface NavLink {
  href: string
  label: string
}

export function sectionFor(pathname: string): Section {
  if (/^\/(weddings|ketubahs|invitations)(\/|$)/.test(pathname)) return 'weddings'
  if (/^\/(design|all-projects|work)(\/|$)/.test(pathname)) return 'design'
  return 'general'
}

export const MENUS: Record<Section, NavLink[]> = {
  design: [
    { href: '/', label: 'Home' },
    { href: '/all-projects', label: 'Design Work' },
    { href: '/design/services', label: 'Services' },
    { href: '/design/faq', label: 'FAQ' },
    { href: '/about', label: 'About' },
    { href: '/weddings', label: 'Weddings' },
  ],
  weddings: [
    { href: '/', label: 'Home' },
    { href: '/weddings', label: 'Weddings' },
    { href: '/weddings/about', label: 'About the Art' },
    { href: '/weddings/process', label: 'Ordering' },
    { href: '/weddings/faq', label: 'FAQ' },
    { href: '/about', label: 'About' },
    { href: '/all-projects', label: 'Design Work' },
  ],
  general: [
    { href: '/', label: 'Home' },
    { href: '/all-projects', label: 'Design Work' },
    { href: '/weddings', label: 'Weddings' },
    { href: '/about', label: 'About' },
  ],
}
