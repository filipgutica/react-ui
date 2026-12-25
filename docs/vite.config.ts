import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { alias } from '../vite.shared.js'

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react()],
  resolve: { alias },
  build: { outDir: '../docs-dist', emptyOutDir: true },
})
