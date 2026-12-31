import { readFileSync } from 'node:fs'

import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

import { pageClasses } from '../docs/src/component-docs.js'

const parse = (file: string) => postcss.parse(readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8'))

describe.each(['styles.css', 'charts.css', 'site.css'])('%s', (sheet) => {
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

  // The base draws every corner as a squircle, and corner-shape does not inherit, so a pill without its own is squared off.
  it('draws a pill, a circle, and a fill inside one with round corners', () => {
    const squared: string[] = []
    parse(sheet).walkDecls('border-radius', ({ value, parent }) => {
      const shape = value === 'inherit' ? 'inherit' : /--radius-(pill|circle)|50%/.test(value) ? 'round' : undefined
      if (shape && !(parent as postcss.Rule).some(node => node.type === 'decl' && node.prop === 'corner-shape' && node.value === shape)) squared.push((parent as postcss.Rule).selector)
    })
    expect(squared).toEqual([])
  })
})

it('the docs list each page class', () => {
  const names = new Set<string>()
  postcss.parse(readFileSync(new URL('../src/site/page.css', import.meta.url), 'utf8')).walkRules(({ selector }) => {
    for (const [, name] of selector.matchAll(/\.(fg-site-[\w-]+)/g)) names.add(name!)
  })
  // These belong to a component. The page only places them.
  const own = [...names].filter(name => !/^fg-site-(header|rail|contents)/.test(name))
  expect(own.toSorted()).toEqual(pageClasses.map(({ name }) => name).toSorted())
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
