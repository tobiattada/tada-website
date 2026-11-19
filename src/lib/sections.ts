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
