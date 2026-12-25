// Writes the two stylesheets: dist/styles.css joins src/styles, and dist/tokens.css keeps only the custom
// properties of the design system's tokens.css. That file also styles body, headings, and links, which this
// package never does.
import { createRequire } from 'node:module'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

import postcss from 'postcss'

const root = new URL('../', import.meta.url)
const read = url => readFileSync(url, 'utf8')
const require = createRequire(import.meta.url)

const isTokenRule = rule => rule.nodes
  .filter(node => node.type === 'decl')
  .every(({ prop }) => prop.startsWith('--') || prop === 'color-scheme')

const tokens = postcss.parse(read(require.resolve('@filipgutica/design-system/tokens.css')))
tokens.walkComments(comment => { comment.remove() })
tokens.each((node) => {
  if (node.type === 'rule' ? !isTokenRule(node) : node.name !== 'media') node.remove()
})
const { version } = JSON.parse(read(require.resolve('@filipgutica/design-system/package.json')))

mkdirSync(new URL('dist/', root), { recursive: true })
writeFileSync(new URL('dist/tokens.css', root), `/* Custom properties of @filipgutica/design-system ${version}. MIT. Generated; do not edit. */\n${tokens.toString().trim()}\n`)

const styles = new URL('src/styles/', root)
// Naming the layers first keeps the order right whichever stylesheet loads first.
writeFileSync(new URL('dist/styles.css', root), [
  '@layer base, components;',
  ...readdirSync(styles).filter(name => name.endsWith('.css')).sort().map(name => read(new URL(name, styles)).trim()),
].join('\n\n') + '\n')
