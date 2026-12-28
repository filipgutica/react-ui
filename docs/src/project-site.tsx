import { CodeBlock, Kbd } from '@filipgutica/react-ui'
import { Capture, CommandList, SiteHeader, SiteNav, SkipLink, Steps } from '@filipgutica/react-ui/site'

import { captures } from './captures.js'

const captions: Readonly<Record<string, string>> = {
  list: 'Each row is one worktree. The state says whether it can go.',
  clean: 'A dry run changes nothing.',
  pick: 'Arrow keys move, and Enter opens the worktree.',
}
const sections = [
  {
    items: [
      { label: 'Install', href: '#install', terms: 'homebrew' },
      { label: 'What it prints', href: '#captures' },
      { label: 'First run', href: '#first-run' },
      { label: 'Commands', href: '#commands' },
      { label: 'Keys', href: '#keys' },
      { label: 'Good to know', href: '#notes' },
    ],
  },
]
const pages = [
  { items: [{ label: 'Component library', href: './' }, { label: 'Page classes', href: './#/page-classes' }] },
  { label: 'Examples', items: [{ label: 'Project page', href: './project-site.html', current: true }] },
]

/**
 * A whole project page, as a server renders it. With `onePage` the navigation holds the page's sections, as on a site with one page.
 * The browser tests draw both.
 */
export function ProjectSite({ onePage = false, projectsUrl }: { onePage?: boolean, projectsUrl?: null }) {
  return (
    <>
      <SkipLink />
      <div className="fg-site-docs">
        <SiteHeader
          project="react-ui"
          projectsUrl={projectsUrl}
          links={[{ label: 'GitHub', href: 'https://github.com/filipgutica/react-ui' }, { label: 'npm', href: 'https://www.npmjs.com/package/@filipgutica/react-ui' }]}
        />
        {onePage
          ? <SiteNav label="On this page" groups={sections} />
          : <SiteNav label="Documentation" groups={pages} contents={sections} find={{ label: 'Find a page' }} />}
        <main id="main">
          <section id="install" className="fg-site-hero" aria-labelledby="title">
            <h1 id="title">One page for one tool.</h1>
            <div className="fg-site-hero__lede">
              <p>This page shows the page classes and the project-site components together. The tool on it, <code>demo</code>, does not exist.</p>
            </div>
            <div className="fg-site-hero__aside">
              <p className="fg-site-meta">Install with Homebrew</p>
              <CodeBlock variant="compact" language="bash" code="brew install filipgutica/tap/demo" wrap />
              <dl className="fg-site-facts">
                <div><dt>Runs on</dt><dd>macOS and Linux</dd></div>
                <div><dt>Source</dt><dd><a href="https://github.com/filipgutica/react-ui">filipgutica/react-ui</a></dd></div>
                <div><dt>Package</dt><dd><a href="https://www.npmjs.com/package/@filipgutica/react-ui">@filipgutica/react-ui</a></dd></div>
              </dl>
            </div>
          </section>
          <section aria-labelledby="captures">
            <h2 id="captures">What it prints</h2>
            <Capture label="Commands" items={captures} renderCaption={({ id }) => <p>{captions[id]}</p>} />
            <dl className="fg-site-legend">
              <div><dt>clean</dt><dd>No changes to lose.</dd></div>
              <div><dt>changed</dt><dd>Files that are not committed.</dd></div>
              <div><dt>merged</dt><dd>Its branch is in main.</dd></div>
            </dl>
          </section>
          <section aria-labelledby="first-run">
            <h2 id="first-run">First run</h2>
            <Steps>
              <li><h3>List what you have</h3><p>Run <code>demo list</code> in a repository.</p></li>
              <li>
                <h3>Remove what is merged</h3>
                <p>Run <code>demo clean --dry-run</code>, then run it without the flag.</p>
                <p className="fg-site-steps__result">The merged worktrees are gone, and their branches stay.</p>
              </li>
            </Steps>
          </section>
          <section aria-labelledby="commands">
            <h2 id="commands">Commands</h2>
            <CommandList items={[{ command: 'demo list', description: 'Lists the worktrees.' }, { command: 'demo clean --dry-run', description: 'Says what it would remove.' }]} />
          </section>
          <section aria-labelledby="keys">
            <h2 id="keys">Keys</h2>
            <CommandList
              copyable={false}
              commandHeader="Key"
              items={[{ command: 'Enter', description: 'Opens the worktree.' }, { command: '?', description: 'Shows the help.' }]}
              renderCommand={({ command }) => <Kbd>{command}</Kbd>}
            />
          </section>
          <section aria-labelledby="notes">
            <h2 id="notes">Good to know</h2>
            <dl className="fg-site-definitions">
              <dt>Scope</dt>
              <dd>It reads one repository. <code>--all</code> reads every repository in your home folder.</dd>
              <dt>Undo</dt>
              <dd>A removed worktree is gone. Its branch and its commits stay.</dd>
            </dl>
          </section>
        </main>
        <footer className="fg-site-footer">
          <a href="https://github.com/filipgutica">Built by Filip Gutica</a>
          <nav aria-label="Project links">
            <a href="https://github.com/filipgutica/react-ui">GitHub</a>
            <a href="https://www.npmjs.com/package/@filipgutica/react-ui">npm</a>
          </nav>
        </footer>
      </div>
    </>
  )
}
