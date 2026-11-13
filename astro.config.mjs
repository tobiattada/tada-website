import { defineConfig } from 'astro/config'
import { fileURLToPath } from 'node:url'
import react from '@astrojs/react'
import cloudflare from '@astrojs/cloudflare'
import keystatic from '@keystatic/astro'

// The Cloudflare adapter is only used for real builds. Local editing (astro dev) runs as plain Node so the
// admin can read and write the content files directly.
const building = process.argv.includes('build')
process.env.TADA_ROOT = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  integrations: [react(), keystatic()],
  adapter: building ? cloudflare({ prerenderEnvironment: 'node' }) : undefined,
  output: 'static',
  // Services now lives on the About page, and ketubahs / invitations share the Weddings page; old links still work.
  redirects: { '/services': '/design/services', '/ketubahs': '/weddings#ketubahs', '/invitations': '/weddings#invitations', '/split': '/' },
  vite: {
    resolve: {
      alias: building ? {} : { 'cloudflare:workers': fileURLToPath(new URL('./src/lib/cf-stub.ts', import.meta.url)) },
    },
  },
})
