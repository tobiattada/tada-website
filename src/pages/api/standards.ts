import type { APIRoute } from 'astro'
import { loadSnapshot } from '../../lib/snapshot'

export const prerender = false

// The "Copy the standard options here" buttons in the admin read the shop's standard sizes and languages from here.
export const GET: APIRoute = async () => {
  const { standardSizes, standardLanguages } = await loadSnapshot()
  return new Response(JSON.stringify({ sizes: standardSizes, languages: standardLanguages }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}
