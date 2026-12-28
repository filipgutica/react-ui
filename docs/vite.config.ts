import { readFileSync } from 'node:fs'

import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

import { siteThemeBootScript } from '../src/site/appearance-boot.js'
import { alias, prerender } from '../vite.shared.js'
import { ProjectSite } from './src/project-site.js'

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

/** Publishes the list that every project site's menu loads, at the address in `SITE_PROJECTS_URL`. */
const projects = (): Plugin => {
  const read = () => readFileSync(`${import.meta.dirname}/../src/site/projects.json`)
  return {
    name: 'projects',
    configureServer(server) {
      server.middlewares.use('/projects.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json')
        response.end(read())
      })
    },
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'projects.json', source: read() }) },
  }
}

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react(), themeBoot(), projects(), prerender({ '/project-site.html': createElement(ProjectSite) })],
  resolve: { alias },
  build: { outDir: '../docs-dist', emptyOutDir: true, rolldownOptions: { input: ['index.html', 'project-site.html'].map(file => `${import.meta.dirname}/${file}`) } },
  preview: { headers: { 'Content-Security-Policy': CSP } },
})
