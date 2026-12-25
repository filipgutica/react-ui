import { CodeBlock, RadioCard, RadioCardGroup } from '@filipgutica/react-ui'
import { useSiteAppearance } from '@filipgutica/react-ui/site'
import type { SiteAppearanceChoice } from '@filipgutica/react-ui/site'

import { themes } from '../theme.js'
import type { ThemeId } from '../theme.js'
import { PageHeader, Section } from './parts.js'

const appearances = [
  { value: 'system', label: 'System', text: 'Follows the device' },
  { value: 'light', label: 'Light', text: 'Always light' },
  { value: 'dark', label: 'Dark', text: 'Always dark' },
] as const satisfies readonly { value: SiteAppearanceChoice, label: string, text: string }[]

export function ThemesPage({ theme, onThemeChange }: { theme: ThemeId, onThemeChange: (id: ThemeId) => void }) {
  const { choice, chooseAppearance } = useSiteAppearance()
  const imports = ['@filipgutica/react-ui/tokens.css', ...theme === 'graphite-indigo' ? [] : [`@filipgutica/design-system/themes/${theme}.css`], '@filipgutica/react-ui/styles.css']
  return (
    <article>
      <PageHeader title="Themes" summary="The design system's themes change colours, and keep type, spacing, and structure. Pick one to see this whole site in it." />
      <Section id="appearance" title="Appearance" intro="Every project site shares this choice.">
        <RadioCardGroup aria-labelledby="appearance" value={choice} onValueChange={value => chooseAppearance(value as SiteAppearanceChoice)}>
          {appearances.map(({ value, label, text }) => <RadioCard key={value} value={value}><strong>{label}</strong><span>{text}</span></RadioCard>)}
        </RadioCardGroup>
      </Section>
      <Section id="theme" title="Theme" intro="This choice stays on this site.">
        <RadioCardGroup aria-labelledby="theme" value={theme} onValueChange={value => onThemeChange(value as ThemeId)}>
          {themes.map(({ id, label }) => <RadioCard key={id} value={id}>{label}</RadioCard>)}
        </RadioCardGroup>
      </Section>
      <Section id="use" title="Use it" intro={theme === 'graphite-indigo' ? 'Graphite Indigo is in tokens.css, so it needs no import of its own.' : 'Install @filipgutica/design-system, and import the theme after tokens.css.'}>
        <CodeBlock title="main.tsx" language="tsx" code={imports.map(file => `import '${file}'`).join('\n')} />
      </Section>
    </article>
  )
}
