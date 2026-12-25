import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { alias } from '../vite.shared.js'

// A strict policy: a component that writes a <style> element breaks it, and the tests fail.
export const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:"

export default defineConfig({
  root: `${import.meta.dirname}/fixtures`,
  plugins: [react()],
  resolve: { alias },
  build: { outDir: '../../test-results/fixture', emptyOutDir: true, assetsInlineLimit: 0, modulePreload: false },
  preview: { headers: { 'Content-Security-Policy': CSP } },
})
