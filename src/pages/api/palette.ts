import type { APIRoute } from 'astro'
import { loadSnapshot } from '../../lib/snapshot'

export const prerender = false

// The colour swatches in the admin read the saved palette from here.
export const GET: APIRoute = async () => {
  const { palette } = await loadSnapshot()
  return new Response(JSON.stringify(palette), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}
