import interLicence from '@filipgutica/design-system/fonts/OFL-Inter.txt?url&no-inline'
import monoLicence from '@filipgutica/design-system/fonts/OFL-JetBrains-Mono.txt?url&no-inline'
import { Button, SegmentedControl } from '@filipgutica/react-ui'
import type { ComponentType } from 'react'
import { useEffect, useState } from 'react'

const components = import.meta.glob<{ default: ComponentType }>('./examples/*.tsx', { eager: true })
const sources = import.meta.glob<string>('./examples/*.tsx', { eager: true, query: '?raw', import: 'default' })

const examples = [
  ['tasks', 'Tasks', 'Add, tick, edit, and undo. Each row has separate targets for the check, the task, and its menu.'],
  ['task-actions', 'Task actions', 'On a touch screen, swipe left for Archive or fully right to complete. The menu, a long press, and a right click offer the same actions.'],
  ['stat-tiles', 'Stat tiles', 'Headline counts that link to their records or filter the list below.'],
  ['buttons', 'Buttons', 'One primary action for each decision. A busy button keeps focus.'],
  ['fields', 'Fields', 'Native inputs with a label, a description, or an error.'],
  ['choices', 'Choices', 'Checkboxes, switches, segmented controls, radio cards, and a slider.'],
  ['overlays', 'Overlays', 'A dialog is a bottom sheet on phones. A sheet slides in from an edge.'],
  ['status', 'Status', 'Alerts, badges, progress, and scores.'],
  ['structure', 'Structure', 'Cards, tabs, breadcrumbs, and figures.'],
] as const

type Appearance = 'system' | 'light' | 'dark'

export function App() {
  const [appearance, setAppearance] = useState<Appearance>('system')
  useEffect(() => {
    if (appearance === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = appearance
  }, [appearance])

  return (
    <div className="page">
      <header className="top">
        <h1>react-ui</h1>
        <SegmentedControl
          label="Appearance"
          size="sm"
          value={appearance}
          onValueChange={setAppearance}
          items={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
        />
      </header>
      <p className="lede">Accessible React components on the Filip Gutica design system. Built on shadcn/ui and Radix, with no Tailwind step and no global styles.</p>
      <pre tabIndex={0} aria-label="Install"><code>pnpm add @filipgutica/react-ui</code></pre>
      <p className="links">
        <Button asChild><a href="https://github.com/filipgutica/react-ui/blob/main/docs/API.md">Read the API</a></Button>
        <Button asChild variant="secondary"><a href="https://github.com/filipgutica/react-ui">GitHub</a></Button>
      </p>
      <nav aria-label="Examples"><ul className="contents">{examples.map(([id, title]) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ul></nav>
      <main>
        {examples.map(([id, title, text]) => {
          const Example = components[`./examples/${id}.tsx`]!.default
          return (
            <section key={id} id={id} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`}>{title}</h2>
              <p>{text}</p>
              <div className="stage"><Example /></div>
              <details>
                <summary>Source</summary>
                <pre tabIndex={0} aria-label={`${title} source`}><code>{sources[`./examples/${id}.tsx`]}</code></pre>
              </details>
            </section>
          )
        })}
      </main>
      <footer>Fonts: <a href={interLicence}>Inter</a> and <a href={monoLicence}>JetBrains Mono</a>, under the SIL Open Font License.</footer>
    </div>
  )
}
