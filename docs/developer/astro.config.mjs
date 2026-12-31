import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  site: process.env.DEV_SITE || 'https://wukongnotnull.github.io',
  base: process.env.DEV_BASE || '/manta/developers/',
  trailingSlash: 'always',
  integrations: [react(), mdx()],
  vite: { plugins: [tailwind()] },
  devToolbar: { enabled: false }
})
