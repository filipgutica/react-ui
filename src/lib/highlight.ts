import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'

export interface CodeToken {
  content: string
  color?: string | undefined
}

const loaders = {
  bash: () => import('shiki/langs/bash.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  jsx: () => import('shiki/langs/jsx.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
}
export type CodeLanguage = keyof typeof loaders

const color = (scope: string[], token: string) => ({ scope, settings: { foreground: `var(--color-${token})` } })

// The JavaScript engine needs no WebAssembly, so a strict script-src needs no exception.
const highlighter = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [],
  themes: [{
    name: 'fg',
    fg: 'var(--color-code-text)',
    bg: 'var(--color-code)',
    settings: [
      color(['comment'], 'syntax-comment'),
      color(['keyword', 'storage'], 'syntax-keyword'),
      color(['string'], 'syntax-string'),
      color(['constant.numeric', 'constant.language'], 'syntax-number'),
      color(['entity.name.function', 'support.function'], 'syntax-function'),
      color(['entity.name.type', 'entity.name.class', 'support.type', 'support.class'], 'syntax-type'),
      color(['variable'], 'syntax-variable'),
      color(['keyword.operator'], 'syntax-operator'),
      color(['punctuation'], 'syntax-punctuation'),
      color(['entity.name.tag'], 'syntax-tag'),
      color(['entity.other.attribute-name'], 'syntax-attribute'),
    ],
  }],
})

export const highlight = async (code: string, language: CodeLanguage): Promise<CodeToken[][]> => {
  if (!highlighter.getLoadedLanguages().includes(language)) await highlighter.loadLanguage((await loaders[language]()).default)
  const { tokens } = highlighter.codeToTokens(code, { lang: language, theme: 'fg' })
  // Grammars drop carriage returns. Put them back, so the text on screen is the text that Copy copies.
  return code.split('\n').map((line, index) => {
    const parts = (tokens[index] ?? []).map(({ content, color }) => ({ content, color }))
    return line.endsWith('\r') ? [...parts, { content: '\r' }] : parts
  })
}
