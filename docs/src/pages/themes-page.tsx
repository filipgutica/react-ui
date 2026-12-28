import { Alert, Button, CodeBlock, Field, RadioCard, RadioCardGroup, Table, Textarea } from '@filipgutica/react-ui'
import { useSiteAppearance } from '@filipgutica/react-ui/site'
import type { SiteAppearanceChoice } from '@filipgutica/react-ui/site'
import { parseVsCodeTheme, ThemeValidationError } from '@filipgutica/react-ui/theme'
import type { NormalizedTheme } from '@filipgutica/react-ui/theme'
import { useRef, useState } from 'react'

import { themes } from '../theme.js'
import type { DocsTheme, ThemeId } from '../theme.js'
import { PageHeader, Section } from './parts.js'

const appearances = [
  { value: 'system', label: 'System', text: 'Follows the device' },
  { value: 'light', label: 'Light', text: 'Always light' },
  { value: 'dark', label: 'Dark', text: 'Always dark' },
] as const satisfies readonly { value: SiteAppearanceChoice, label: string, text: string }[]

const depths = [
  { token: '--shadow-raise', use: 'Controls at rest', examples: 'Button, RadioCard, the thumb of Switch and SegmentedControl' },
  { token: '--shadow-surface', use: 'Containers that hold content', examples: 'Card, Surface, CodeBlock' },
  { token: '--shadow-sink', use: 'Pressed controls and wells', examples: 'A pressed Button, a checked RadioCard, the track of Switch' },
  { token: '--shadow-nav-current', use: 'The selected row', examples: 'The open page in SiteNav, the selected tab' },
  { token: '--shadow-dialog', use: 'Layers above the page', examples: 'Dialog, Sheet, OverflowMenu' },
] as const

const applyCode = `import { applySemanticTheme, parseVsCodeTheme } from '@filipgutica/react-ui/theme'

const theme = parseVsCodeTheme({ source, fileName: 'theme.json' })
applySemanticTheme({ root: document.documentElement, theme })`

function PasteTheme({ onPaste }: { onPaste: (theme: NormalizedTheme) => void }) {
  const [source, setSource] = useState('')
  const [error, setError] = useState('')
  const [applied, setApplied] = useState<NormalizedTheme>()
  const field = useRef<HTMLTextAreaElement>(null)
  const apply = () => {
    setApplied(undefined)
    try {
      const theme = parseVsCodeTheme({ source, fileName: 'Pasted theme.json' })
      setError('')
      setApplied(theme)
      onPaste(theme)
    } catch (problem) {
      if (!(problem instanceof ThemeValidationError)) throw problem
      setError(problem.message)
      field.current?.focus()
    }
  }
  return (
    <>
      <Field label="Theme JSON" description="Comments and trailing commas are fine." error={error}>
        <Textarea ref={field} rows={8} spellCheck={false} autoCapitalize="off" autoComplete="off" value={source} onChange={event => setSource(event.currentTarget.value)} />
      </Field>
      <div className="row"><Button onClick={apply}>Apply theme</Button></div>
      {applied
        ? (
            <Alert tone={applied.problems.length > 0 ? 'warning' : 'success'}>
              <div>
                <p>Applied {applied.name}.{applied.problems.length > 0 ? ' Some text may be hard to read. It fails these contrast checks:' : ''}</p>
                {applied.problems.length > 0
                  ? <ul>{applied.problems.map(({ check, kind, ratio, min }) => <li key={`${check} ${kind}`}>{check}: {ratio.toFixed(2)}:1, needs {min}:1, in {kind === 'theme' ? "the theme's colours" : 'core colours'}</li>)}</ul>
                  : null}
              </div>
            </Alert>
          )
        : null}
    </>
  )
}

export function ThemesPage({ theme, chooseTheme, pasted, pasteTheme }: DocsTheme) {
  // The app sets data-theme, because a pasted theme sets it too.
  const { choice, chooseAppearance } = useSiteAppearance({ applyToRoot: false })
  const imports = ['@filipgutica/react-ui/tokens.css', ...theme === 'graphite-indigo' ? [] : [`@filipgutica/design-system/themes/${theme}.css`], '@filipgutica/react-ui/styles.css']
  return (
    <article>
      <PageHeader title="Themes" summary="The design system's themes change colours, and keep type, spacing, and structure. Pick one to see this whole site in it." />
      <Section id="appearance" title="Appearance" intro="Every project site shares this choice. A new choice ends a pasted theme.">
        <RadioCardGroup aria-labelledby="appearance" value={choice} onValueChange={value => chooseAppearance(value as SiteAppearanceChoice)}>
          {appearances.map(({ value, label, text }) => <RadioCard key={value} value={value}><strong>{label}</strong><span>{text}</span></RadioCard>)}
        </RadioCardGroup>
      </Section>
      <Section id="theme" title="Theme" intro="This choice stays on this site.">
        <RadioCardGroup aria-labelledby="theme" value={theme} onValueChange={value => chooseTheme(value as ThemeId)}>
          {themes.map(({ id, label }) => <RadioCard key={id} value={id}>{label}</RadioCard>)}
          {pasted ? <RadioCard value="pasted"><span className="theme-name">{pasted.name}</span></RadioCard> : null}
        </RadioCardGroup>
      </Section>
      <Section id="vs-code" title="Try a VS Code theme" intro="Paste a color theme file. It stays in this browser.">
        <PasteTheme onPaste={pasteTheme} />
      </Section>
      {theme === 'pasted'
        ? (
            <Section id="use" title="Use it" intro="Install @filipgutica/design-system. Its mapper reads the theme file.">
              <CodeBlock title="theme.ts" language="ts" code={applyCode} />
            </Section>
          )
        : (
            <Section id="use" title="Use it" intro={theme === 'graphite-indigo' ? 'Graphite Indigo is in tokens.css, so it needs no import of its own.' : 'Install @filipgutica/design-system, and import the theme after tokens.css.'}>
              <CodeBlock title="main.tsx" language="tsx" code={imports.map(file => `import '${file}'`).join('\n')} />
            </Section>
          )}
      <Section id="depth" title="Depth" intro="These tokens draw the depth of each part.">
        <Table label="Depth tokens" className="depth-table">
          <thead><tr><th scope="col">Token</th><th scope="col">Use for</th><th scope="col">Examples</th></tr></thead>
          <tbody>
            {depths.map(({ token, use, examples }) => <tr key={token}><th scope="row"><code>{token}</code></th><td>{use}</td><td>{examples}</td></tr>)}
          </tbody>
        </Table>
      </Section>
    </article>
  )
}
