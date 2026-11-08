import type { APIRoute } from 'astro'
import { buildSnapshot } from '../lib/snapshot-build'

// Built once with the site. Only the checkout and admin routes read it; it holds prices and options, which
// are already public on the product pages.
export const prerender = true

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildSnapshot()), { headers: { 'Content-Type': 'application/json' } })
