import { readFileSync } from 'node:fs'

import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const parse = (file: string) => postcss.parse(readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8'))

describe.each(['styles.css', 'site.css'])('%s', (sheet) => {
  it('styles only the elements this package draws', () => {
    const outside: string[] = []
    parse(sheet).walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && (rule.parent as postcss.AtRule).name === 'keyframes') return
      for (const selector of rule.selectors) if (!/\.fg-|\[class\^="fg-"\]|\[class\*=" fg-"\]/.test(selector)) outside.push(selector)
    })
    expect(outside).toEqual([])
  })

  it('keeps every rule in a layer, so an app can override it', () => {
    expect(parse(sheet).nodes.filter(node => node.type !== 'comment' && !(node.type === 'atrule' && node.name === 'layer'))).toEqual([])
  })

  it('reads only custom properties that tokens.css or a component sets', () => {
    const known = new Set<string>()
    for (const file of ['tokens.css', 'styles.css', sheet]) parse(file).walkDecls(/^--/, ({ prop }) => { known.add(prop) })
    const unknown = new Set<string>()
    parse(sheet).walkDecls(({ value }) => {
      for (const [, name, fallback] of value.matchAll(/var\((--[\w-]+)(,)?/g)) if (!fallback && !known.has(name!)) unknown.add(name!)
    })
    expect([...unknown]).toEqual([])
  })
})

describe('tokens.css', () => {
  it('sets custom properties and the colour scheme, and nothing else', () => {
    const others: string[] = []
    let count = 0
    parse('tokens.css').walkDecls(({ prop }) => {
      if (prop.startsWith('--')) count += 1
      else if (prop !== 'color-scheme') others.push(prop)
    })
    expect(others).toEqual([])
    expect(count).toBeGreaterThan(100)
  })
})
