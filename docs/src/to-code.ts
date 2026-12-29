import * as core from '@filipgutica/react-ui'
import * as charts from '@filipgutica/react-ui/charts'
import * as site from '@filipgutica/react-ui/site'
import { Children, Fragment, isValidElement } from 'react'
import type { ReactNode } from 'react'

const entries = { '@filipgutica/react-ui': core, '@filipgutica/react-ui/charts': charts, '@filipgutica/react-ui/site': site } as const

/** Sheet's parts are Dialog's parts under another name, so the tree says which name to print. */
const nameOf = (type: unknown, prefix: string): { name: string, from: string } => {
  const found = Object.entries(entries).flatMap(([from, exports]) => Object.entries(exports).filter(([, value]) => value === type).map(([name]) => ({ name, from })))
  const match = found.find(({ name }) => name.startsWith(prefix)) ?? found[0]
  if (!match) throw new Error('A sandbox may draw only native elements and components from the library')
  return match
}

const isPlain = (text: string) => !/["{}<>\n\\]/.test(text)
const quote = (text: string) => `'${text.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'').replaceAll('\n', '\\n')}'`
const indent = (text: string) => text.replaceAll(/^(?=.)/gm, '  ')

const printed = new WeakMap<object, string>()
/** Gives a function the source that the printed code shows. Without it a function prints as `() => {}`. */
export const printAs = <F extends (...args: never[]) => unknown>(source: string, run: F): F => {
  printed.set(run, source)
  return run
}

/** The TSX that draws a tree of library components, with its import. */
export const toCode = (tree: ReactNode, { prefix = 'Dialog' }: { prefix?: string | undefined } = {}): string => {
  const imports = new Map<string, Set<string>>()

  const literal = (value: unknown): string => {
    if (typeof value === 'string') return quote(value)
    if (typeof value === 'function') return printed.get(value) ?? '() => {}'
    if (isValidElement(value)) return element(value)
    if (Array.isArray(value)) return `[\n${value.map(item => indent(literal(item))).join(',\n')},\n]`
    if (typeof value === 'object' && value !== null) {
      return `{ ${Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => `${key}: ${literal(item)}`).join(', ')} }`
    }
    return String(value)
  }

  const attribute = ([name, value]: [string, unknown]): string => {
    if (value === true) return name
    return typeof value === 'string' && isPlain(value) ? `${name}="${value}"` : `${name}={${literal(value)}}`
  }

  const element = (node: ReactNode): string => {
    if (typeof node === 'string' || typeof node === 'number') return isPlain(String(node)) ? String(node) : `{${literal(String(node))}}`
    if (!isValidElement<Record<string, unknown>>(node)) return ''
    const { children, ...rest } = node.props
    let tag = ''
    if (typeof node.type === 'string') tag = node.type
    else if (node.type !== Fragment) {
      const { name, from } = nameOf(node.type, prefix)
      imports.set(from, (imports.get(from) ?? new Set()).add(name))
      tag = name
    }
    const attributes = Object.entries(rest).filter(([, value]) => value !== undefined).map(attribute)
    const inline = [tag, ...attributes].join(' ')
    const long = inline.length > 76 || inline.includes('\n')
    const open = long ? `${tag}\n${indent(attributes.join('\n'))}\n` : inline
    const inner = Children.toArray(children as ReactNode).map(element).filter(Boolean)
    if (inner.length === 0) return `<${open}${long ? '' : ' '}/>`
    const oneLine = `<${open}>${inner.join('')}</${tag}>`
    if (inner.length === 1 && !oneLine.includes('\n') && oneLine.length <= 90) return oneLine
    return `<${open}>\n${indent(inner.join('\n'))}\n</${tag}>`
  }

  const body = element(tree)
  const lines = [...imports].map(([from, names]) => `import { ${[...names].sort().join(', ')} } from '${from}'`)
  return `${lines.join('\n')}\n\n${body}`
}
