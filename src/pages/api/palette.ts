import type { APIRoute } from 'astro'
import { reader } from '../../lib/content'
import { DEFAULT_PALETTE, normalizeColor } from '../../lib/colors'

export const prerender = false

// The colour swatches in the admin read the saved palette from here.
export const GET: APIRoute = async () => {
  const saved = await reader.singletons.palette.read()
  const list = (saved?.colors ?? [])
    .filter((c) => c.name || c.hex)
    .map((c) => ({ name: c.name || c.hex, hex: normalizeColor(c.hex) }))
  return new Response(JSON.stringify(list.length ? list : DEFAULT_PALETTE), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}
