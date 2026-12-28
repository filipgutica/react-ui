import interLicence from '@filipgutica/design-system/fonts/OFL-Inter.txt?url&no-inline'
import monoLicence from '@filipgutica/design-system/fonts/OFL-JetBrains-Mono.txt?url&no-inline'
import { Button } from '@filipgutica/react-ui'
import { Prose, SiteHeader, SiteNav, SkipLink } from '@filipgutica/react-ui/site'
import type { SiteNavGroup } from '@filipgutica/react-ui/site'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import { componentGroups, findComponentDoc } from './component-docs.js'
import { examplePages } from './examples.js'
import { ComponentPage } from './pages/component-page.js'
import { ExamplePage } from './pages/example-page.js'
import { HomePage } from './pages/home-page.js'
import { PageClassesPage } from './pages/page-classes.js'
import { HeadingContext, PageHeader } from './pages/parts.js'
import { SandboxPage } from './pages/sandbox-page.js'
import { ThemesPage } from './pages/themes-page.js'
import { parseRoute, useHash } from './router.js'
import { useDocsTheme } from './theme.js'

const links = [
  { label: 'GitHub', href: 'https://github.com/filipgutica/react-ui' },
  { label: 'npm', href: 'https://www.npmjs.com/package/@filipgutica/react-ui' },
] as const

const navigation = (currentHref: string): SiteNavGroup[] => [
  { items: [{ label: 'Introduction', href: '#/' }, { label: 'Themes', href: '#/themes', terms: 'dark light colour' }, { label: 'Page classes', href: '#/page-classes', terms: 'project site hero footer facts legend definitions fg-site-docs' }, ...examplePages.map(({ slug, title, terms }) => ({ label: title, href: `#/examples/${slug}`, terms }))] },
  ...componentGroups.map(({ label, components }) => ({ label, items: components.map(({ slug, title, terms }) => ({ label: title, href: `#/components/${slug}`, terms })) })),
].map(group => ({ ...group, items: group.items.map(item => ({ ...item, current: item.href === currentHref })) }))

export function App() {
  const hash = useHash()
  const { page, slug } = parseRoute(hash)
  const [theme, chooseTheme] = useDocsTheme()
  const heading = useRef<HTMLHeadingElement>(null)

  let href = ''
  let title = 'Page not found'
  let content: ReactNode = (
    <article>
      <PageHeader title={title} summary="No page has this address." />
      <Button asChild><a href="#/">Go to the introduction</a></Button>
    </article>
  )
  const doc = findComponentDoc(slug)
  const example = examplePages.find(item => item.slug === slug)
  if (page === 'home') [href, title, content] = ['#/', 'Component library', <HomePage key="home" />]
  else if (page === 'themes') [href, title, content] = ['#/themes', 'Themes', <ThemesPage key="themes" theme={theme} onThemeChange={chooseTheme} />]
  else if (page === 'page-classes') [href, title, content] = ['#/page-classes', 'Page classes', <PageClassesPage key="page-classes" />]
  else if (page === 'examples' && example) [href, title, content] = [`#/examples/${slug}`, example.title, <ExamplePage key={slug} {...example} />]
  else if (page === 'components' && doc) [href, title, content] = [`#/components/${slug}`, doc.title, <ComponentPage key={slug} doc={doc} />]
  else if (page === 'sandbox' && doc) [href, title, content] = [`#/components/${slug}`, `${doc.title} sandbox`, <SandboxPage key={`sandbox-${slug}`} doc={doc} />]

  useEffect(() => { document.title = `${title} · React UI` }, [title])
  // A new page starts at its top, with focus on its heading. The first page leaves focus alone.
  const shownHash = useRef(hash)
  useEffect(() => {
    if (shownHash.current === hash) return
    shownHash.current = hash
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [hash])

  return (
    <HeadingContext value={heading}>
      <SkipLink />
      <SiteHeader className="docs-header" project="react-ui" links={links} />
      <div className="docs-shell">
        <SiteNav className="docs-nav" label="Components" groups={navigation(href)} find={{ label: 'Find a component', noun: 'component' }} destinationRef={heading} />
        <Prose asChild>
          <main id="main" className="docs-main">
            {content}
            <footer>Fonts: <a href={interLicence}>Inter</a> and <a href={monoLicence}>JetBrains Mono</a>, under the SIL Open Font License.</footer>
          </main>
        </Prose>
      </div>
    </HeadingContext>
  )
}
