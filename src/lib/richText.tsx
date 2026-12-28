import { fields } from '@keystatic/core'
import { mark } from '@keystatic/core/content-components'
import { colorField } from './colorField'
import { TEXT_CASE, TEXT_FONTS, TEXT_SIZES, TEXT_SPACING, textStyleCss } from './textStyle'

const BUTTON = 'Font and style'

/**
 * The editor marks the selected words first and only offers their options (a pencil) once the cursor is inside them.
 * This does those steps for you, so the button opens the options right away. If anything is not found it simply
 * stops, and the pencil still works by hand.
 */
async function openStyleOptions(event: MouseEvent) {
  const button = (event.target as Element | null)?.closest?.(`[aria-label="${BUTTON}"]`)
  const field = button?.closest('[data-keystatic-editor="root"], [id^="keystatic-editor-root"]')?.parentElement
  if (!button || !field) return
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
  await wait(60)
  // Pressing it on words that already had a style removes the style: nothing to choose then.
  const selection = window.getSelection()
  if (button.getAttribute('aria-checked') !== 'true' || !selection?.rangeCount || selection.isCollapsed) return
  const range = selection.getRangeAt(0)
  const styled = [...field.querySelectorAll('[contenteditable=true] [data-component="textStyle"]')].find((el) => range.intersectsNode(el))
  const text = styled && document.createTreeWalker(styled, NodeFilter.SHOW_TEXT).nextNode()
  if (!text) return
  styled.closest<HTMLElement>('[contenteditable=true]')?.focus()
  selection.collapse(text, Math.floor((text.textContent?.length ?? 0) / 2))
  // The pencil appears a moment later; the options open in their own window, outside this editor.
  for (let i = 0; i < 8; i++) {
    await wait(150)
    if (document.querySelector('[role="dialog"][aria-labelledby]')) return
    field.querySelector<HTMLButtonElement>('[role="dialog"] button')?.click()
  }
}

// The admin page does not load the site's styles, so give its editors the site's fonts for the live preview.
if (typeof document !== 'undefined' && location.pathname.startsWith('/keystatic') && !document.getElementById('site-fonts')) {
  const style = document.createElement('style')
  style.id = 'site-fonts'
  style.textContent = `@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');
@font-face { font-family: 'Suisse'; src: url('/fonts/suisseintl-regular-webfont.woff2') format('woff2'); font-display: swap; }
@font-face { font-family: 'Suisse Mono'; src: url('/fonts/suisseintlmono-regular.woff2') format('woff2'); font-display: swap; }`
  document.head.append(style)
  document.addEventListener('click', openStyleOptions, true)
}

const choices = (label: string, list: Record<string, { label: string }>) =>
  fields.select({
    label,
    options: [{ label: 'Page default', value: 'default' }, ...Object.entries(list).map(([value, o]) => ({ label: o.label, value }))],
    defaultValue: 'default',
  })

/** Extra toolbar button for every text editor: font, size, colour, spacing and capitals for the selected words. */
export const textTools = {
  textStyle: mark({
    label: BUTTON,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18 8 5l5 13M4.8 13.5h6.4M15 11h6M18 11v7" />
      </svg>
    ),
    schema: {
      font: choices('Font', TEXT_FONTS),
      size: choices('Size', TEXT_SIZES),
      spacing: choices('Letter spacing', TEXT_SPACING),
      letters: choices('Capitals', TEXT_CASE),
      color: colorField({ label: 'Text colour', defaultValue: 'none', allowNone: true, noneLabel: 'Page default' }),
    },
    style: ({ value }) => textStyleCss(value),
  }),
}

/** A short formatted text, for subheadings and intros. `links: false` where the text already sits inside a link. */
export const richLine = (label: string, { description, links = true }: { description?: string; links?: boolean } = {}) =>
  fields.markdoc.inline({
    label,
    description,
    components: textTools,
    options: {
      link: links,
      orderedList: links,
      unorderedList: links,
      heading: false,
      blockquote: false,
      table: false,
      image: false,
      divider: false,
      code: false,
      codeBlock: false,
    },
  })
