import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { defineConfig } from 'vite'

import { ProjectSite } from '../docs/src/project-site.js'
import { alias, prerender } from '../vite.shared.js'

// A strict policy: a component that writes a <style> element breaks it, and the tests fail.
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:"

export default defineConfig({
  root: `${import.meta.dirname}/fixtures`,
  plugins: [react(), prerender({ '/one-page.html': createElement(ProjectSite, { onePage: true, projectsUrl: null }) })],
  resolve: { alias },
  build: { outDir: '../../test-results/fixture', emptyOutDir: true, assetsInlineLimit: 0, modulePreload: false, rolldownOptions: { input: ['index.html', 'one-page.html'].map(file => `${import.meta.dirname}/fixtures/${file}`) } },
  preview: { headers: { 'Content-Security-Policy': CSP } },
})
