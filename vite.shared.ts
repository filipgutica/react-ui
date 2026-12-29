import { fileURLToPath } from 'node:url'

import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import type { Plugin } from 'vite'

const dist = (file: string): string => fileURLToPath(new URL(`./dist/${file}`, import.meta.url))

/** Puts each page's server markup in place of `<!--app-->`, as Astro does, so the page shows without JavaScript and then hydrates. */
export const prerender = (pages: Readonly<Record<string, ReactElement>>): Plugin => ({
  name: 'prerender',
  transformIndexHtml: { order: 'pre', handler: (html, { path }) => html.replace('<!--app-->', () => renderToString(pages[path])) },
})

// The playground and the browser tests use the built package, as an app does. Run `pnpm build` first.
export const alias = [
  { find: '@filipgutica/react-ui/styles.css', replacement: dist('styles.css') },
  { find: '@filipgutica/react-ui/site.css', replacement: dist('site.css') },
  { find: '@filipgutica/react-ui/charts.css', replacement: dist('charts.css') },
  { find: '@filipgutica/react-ui/tokens.css', replacement: dist('tokens.css') },
  { find: /^@filipgutica\/react-ui\/site$/, replacement: dist('site/index.js') },
  { find: /^@filipgutica\/react-ui\/charts$/, replacement: dist('charts/index.js') },
  { find: /^@filipgutica\/react-ui\/theme$/, replacement: dist('theme/index.js') },
  { find: /^@filipgutica\/react-ui$/, replacement: dist('index.js') },
]
