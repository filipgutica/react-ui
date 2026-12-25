import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

import { siteThemeBootScript } from '../src/site/appearance-boot.js'
import { alias } from '../vite.shared.js'

// Stricter than GitHub Pages, which sends no policy. The browser tests fail when the site breaks it.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://filipgutica.github.io"

/** Serves the saved appearance as a file that blocks the first paint, so the page never flashes the wrong theme. */
const themeBoot = (): Plugin => ({
  name: 'theme-boot',
  configureServer(server) {
    server.middlewares.use('/theme-boot.js', (_request, response) => {
      response.setHeader('Content-Type', 'text/javascript')
      response.end(siteThemeBootScript)
    })
  },
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'theme-boot.js', source: siteThemeBootScript }) },
  transformIndexHtml: () => [{ tag: 'script', attrs: { src: './theme-boot.js' }, injectTo: 'head-prepend' }],
})

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react(), themeBoot()],
  resolve: { alias },
  build: { outDir: '../docs-dist', emptyOutDir: true },
  preview: { headers: { 'Content-Security-Policy': CSP } },
})
