import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import netlify from '@astrojs/netlify'
import keystatic from '@keystatic/astro'

export default defineConfig({
  integrations: [react(), keystatic()],
  adapter: netlify(),
  output: 'static',
})
