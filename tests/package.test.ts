import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))

it('asks an app to install nothing but Base UI, TanStack Table, the D3 maths, and the highlighter, and imports Base UI by part', () => {
  expect(Object.keys(JSON.parse(readFileSync(`${root}package.json`, 'utf8')).dependencies)).toEqual(['@base-ui/react', '@tanstack/react-table', 'd3-scale', 'd3-shape', 'shiki'])
  const source = readdirSync(`${root}src`, { recursive: true, encoding: 'utf8' }).filter(file => /\.tsx?$/.test(file)).map(file => readFileSync(`${root}src/${file}`, 'utf8')).join('\n')
  expect(source).not.toMatch(/from '@base-ui\/react'/)
})
