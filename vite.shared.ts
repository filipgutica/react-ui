import { fileURLToPath } from 'node:url'

const dist = (file: string): string => fileURLToPath(new URL(`./dist/${file}`, import.meta.url))

// The playground and the browser tests use the built package, as an app does. Run `pnpm build` first.
export const alias = [
  { find: '@filipgutica/react-ui/styles.css', replacement: dist('styles.css') },
  { find: '@filipgutica/react-ui/site.css', replacement: dist('site.css') },
  { find: '@filipgutica/react-ui/tokens.css', replacement: dist('tokens.css') },
  { find: /^@filipgutica\/react-ui\/site$/, replacement: dist('site/index.js') },
  { find: /^@filipgutica\/react-ui$/, replacement: dist('index.js') },
]
