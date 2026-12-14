import type { APIRoute } from 'astro'
import { loadIntake } from '../../lib/intake'

export const prerender = false

// Downloads the file a couple attached at checkout. The long random number in the link is what protects it.
export const GET: APIRoute = async ({ url }) => {
  const intake = await loadIntake(url.searchParams.get('id'))
  if (!intake?.file) return new Response('Not found', { status: 404 })
  const bytes = Uint8Array.from(atob(intake.file.content), (c) => c.charCodeAt(0))
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${intake.file.filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
