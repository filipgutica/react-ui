import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const src = (file: string): string => fileURLToPath(new URL(`./src/${file}`, import.meta.url))

export default defineConfig({
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
  // The docs import the package by name. These tests read its source, so they need no build.
  resolve: {
    alias: [
      { find: /^@filipgutica\/react-ui\/site$/, replacement: src('site/index.ts') },
      { find: /^@filipgutica\/react-ui\/charts$/, replacement: src('charts/index.ts') },
      { find: /^@filipgutica\/react-ui\/theme$/, replacement: src('theme/index.ts') },
      { find: /^@filipgutica\/react-ui$/, replacement: src('index.ts') },
    ],
  },
})
