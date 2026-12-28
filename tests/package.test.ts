import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { expect, it } from 'vitest'

import { SITE_PROJECTS } from '../src/site/index.js'

const root = fileURLToPath(new URL('..', import.meta.url))

it('asks an app to install nothing but Base UI and the highlighter, and imports Base UI by part', () => {
  expect(Object.keys(JSON.parse(readFileSync(`${root}package.json`, 'utf8')).dependencies)).toEqual(['@base-ui/react', 'shiki'])
  const source = readdirSync(`${root}src`, { recursive: true, encoding: 'utf8' }).filter(file => /\.tsx?$/.test(file)).map(file => readFileSync(`${root}src/${file}`, 'utf8')).join('\n')
  expect(source).not.toMatch(/from '@base-ui\/react'/)
})

it('publishes the project list that SITE_PROJECTS holds', () => {
  expect(JSON.parse(readFileSync(`${root}src/site/projects.json`, 'utf8'))).toEqual(SITE_PROJECTS)
})
