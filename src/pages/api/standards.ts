import type { APIRoute } from 'astro'
import { loadSnapshot } from '../../lib/snapshot'

export const prerender = false

// The admin reads the shop's standard sizes and languages (copy buttons) and the ketubah list (order field) from here.
export const GET: APIRoute = async () => {
  const { standardSizes, standardLanguages, ketubahs, invitations } = await loadSnapshot()
  return new Response(JSON.stringify({
      sizes: standardSizes,
      languages: standardLanguages,
      ketubahs: ketubahs.map((k) => ({ slug: k.slug, title: k.title, image: k.cover || k.photos?.[0] || null, color: k.tileColor })),
      invitations,
    }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}
