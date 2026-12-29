import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'
import { beforeAll, describe, expect, it } from 'vitest'

import { componentDocs } from '../docs/src/component-docs.js'
import type { PropDoc } from '../docs/src/component-docs.js'
import { drawSandbox, sandboxes, startValues } from '../docs/src/sandboxes.js'
import type { Value } from '../docs/src/sandboxes.js'
import { toCode } from '../docs/src/to-code.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = `${root}src/`
const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(`${root}tsconfig.json`, ts.sys.readFile).config, ts.sys, root)

/** Every state that one change of one control gives, starting from the sandbox's first state. */
const sandboxCode = Object.entries(sandboxes).flatMap(([slug, sandbox]) => {
  const start = startValues(sandbox)
  const others = Object.entries(sandbox.controls).flatMap(([key, { options: choices, range }]): Record<string, Value>[] => {
    const values = choices ?? range ?? (typeof start[key] === 'boolean' ? [!start[key]] : ['', 'It\'s "{quoted}" <text>\\'])
    return values.map(value => ({ ...start, [key]: value }))
  })
  return [start, ...others].map((values, index) => ({ name: `${slug}-${index}`, code: toCode(drawSandbox(sandbox, values), { prefix: sandbox.prefix }) }))
})

interface Part { from: string, props: Map<string, { own: boolean, required: boolean, default: string | undefined }> }
const parts = new Map<string, Part>()
let sandboxErrors: string[] = []

beforeAll(() => {
  const files = new Map(sandboxCode.map(({ name, code }) => {
    const at = code.indexOf('\n\n')
    return [`${root}docs/src/generated-${name}.tsx`, `${code.slice(0, at)}\nexport const example = (\n${code.slice(at)}\n)\n`]
  }))
  const host = ts.createCompilerHost(options)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = file => files.has(file) || fileExists(file)
  host.readFile = file => files.get(file) ?? readFile(file)
  host.getSourceFile = (file, target, ...rest) => files.has(file) ? ts.createSourceFile(file, files.get(file)!, target) : getSourceFile(file, target, ...rest)
  const program = ts.createProgram([`${src}index.ts`, `${src}charts/index.ts`, `${src}site/index.ts`, ...files.keys()], options, host)
  const checker = program.getTypeChecker()

  for (const [file, from] of [['index.ts', '@filipgutica/react-ui'], ['charts/index.ts', '@filipgutica/react-ui/charts'], ['site/index.ts', '@filipgutica/react-ui/site']] as const) {
    const source = program.getSourceFile(`${src}${file}`)!
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(source)!)) {
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
      const signature = checker.getTypeOfSymbolAtLocation(target, source).getCallSignatures()[0]
      if (!/^[A-Z][a-z]/.test(symbol.name) || !signature) continue
      const props: Part['props'] = new Map()
      const parameter = signature.parameters[0]
      const binding = signature.declaration?.parameters[0]?.name
      const defaults = new Map(binding && ts.isObjectBindingPattern(binding)
        ? binding.elements.map(({ name, propertyName, initializer }) => [(propertyName ?? name).getText(), initializer?.getText().replaceAll(/(?<=\d)_(?=\d)/g, '')])
        : [])
      if (parameter) {
        for (const property of checker.getApparentType(checker.getTypeOfSymbolAtLocation(parameter, source)).getProperties()) {
          props.set(property.name, {
            own: Boolean(property.declarations?.some(declaration => declaration.getSourceFile().fileName.startsWith(src))),
            required: !(property.flags & ts.SymbolFlags.Optional),
            default: defaults.get(property.name),
          })
        }
      }
      parts.set(symbol.name, { from, props })
    }
  }

  sandboxErrors = [...files.keys()].flatMap((file) => {
    const source = program.getSourceFile(file)!
    return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)]
      .map(({ messageText }) => `${file.slice(root.length)}: ${ts.flattenDiagnosticMessageText(messageText, ' ')}\n${files.get(file)}`)
  })
}, 60_000)

describe('the docs', () => {
  it('has each exported component on one page', () => {
    const documented = componentDocs.flatMap(doc => Object.keys(doc.parts).map(name => `${name} from ${doc.from}`))
    expect(documented.toSorted()).toEqual([...parts].map(([name, { from }]) => `${name} from ${from}`).toSorted())
  })

  it('lists the props that each component takes', () => {
    const problems = componentDocs.flatMap(doc => Object.entries(doc.parts).flatMap(([name, documented]) => {
      const { props } = parts.get(name)!
      const byName = new Map<string, PropDoc>(documented.map(prop => [prop.name, prop]))
      return [
        ...[...props].filter(([prop, { own }]) => own && !byName.has(prop)).map(([prop]) => `${name}.${prop} is missing`),
        ...documented.flatMap((prop) => {
          const actual = props.get(prop.name)
          if (!actual) return [`${name}.${prop.name} does not exist`]
          return [
            ...actual.required === Boolean(prop.required) ? [] : [`${name}.${prop.name} is ${actual.required ? 'required' : 'optional'}`],
            ...actual.default === undefined || actual.default === prop.default ? [] : [`${name}.${prop.name} defaults to ${actual.default}, not ${prop.default}`],
          ]
        }),
      ]
    }))
    expect(problems).toEqual([])
  })

  it('has a demo and a sandbox for each page', () => {
    const demos = readdirSync(`${root}docs/src/demos`).map(file => file.replace('.tsx', ''))
    const slugs = componentDocs.map(({ slug }) => slug)
    expect(demos.toSorted()).toEqual(slugs.toSorted())
    expect(Object.keys(sandboxes).toSorted()).toEqual(slugs.toSorted())
    expect(componentDocs.filter(({ more }) => more && !existsSync(`${root}docs/src/examples/${more.example}.tsx`))).toEqual([])
  })

  it('prints sandbox code that compiles', () => {
    expect(sandboxCode.length).toBeGreaterThan(Object.keys(sandboxes).length)
    expect(sandboxErrors).toEqual([])
  })
})
