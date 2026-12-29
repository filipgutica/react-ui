// Installs the packed tarball in an empty app, as a consumer does, then typechecks, builds, and server-renders it.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const { devDependencies, peerDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const app = mkdtempSync(join(tmpdir(), 'react-ui-consumer-'))
const run = (command, args, cwd = app) => execFileSync(command, args, { cwd, stdio: 'inherit' })
const write = (name, text) => writeFileSync(join(app, name), text)

try {
  // The caller's build is what ships, so do not run it again here.
  run('pnpm', ['pack', '--config.ignore-scripts=true', '--pack-destination', app], root)
  const tarball = readdirSync(app).find(name => name.endsWith('.tgz'))
  const pin = name => [name, devDependencies[name]]
  // The oldest React that the package allows, so an API from a later one fails here.
  const oldest = name => [name, peerDependencies[name].replace('^', '')]
  write('package.json', JSON.stringify({
    private: true,
    type: 'module',
    dependencies: { '@filipgutica/react-ui': `file:./${tarball}`, ...Object.fromEntries(['react', 'react-dom'].map(oldest)) },
    devDependencies: Object.fromEntries([...['@types/react', '@types/react-dom'].map(oldest), ...['typescript', 'vite'].map(pin)]),
  }))
  write('tsconfig.json', JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, exactOptionalPropertyTypes: true, noEmit: true, types: ['vite/client'] },
    include: ['*.tsx'],
  }))
  write('index.html', '<!doctype html><title>Consumer</title><div id="root"></div><script type="module" src="/main.tsx"></script>')
  write('app.tsx', `import { useRef, type ComponentProps } from 'react'
import { Button, ChipGroup, DataTable, OverflowMenu, Progress, QuickEntry, Slider, StatTile, Switch, Tabs, TabsContent, TabsList, TabsTrigger, TaskList, TaskRow, ToggleButton } from '@filipgutica/react-ui'
const editable = false as boolean
// An app's own wrappers take the props of the part they wrap.
const Views = ({ onValueChange, ...props }: ComponentProps<typeof Tabs>) => <Tabs activationMode="manual" {...props} onValueChange={(value: string) => onValueChange?.(value)} />
const Controls = () => {
  const alerts = useRef<HTMLButtonElement>(null)
  const volume = useRef<HTMLSpanElement>(null)
  return (
    <form>
      <Views defaultValue="open" dir="ltr">
        <TabsList label="Tasks" loop={false}><TabsTrigger value="open">Open</TabsTrigger><TabsTrigger value="done" disabled>Done</TabsTrigger></TabsList>
        <TabsContent value="open">Open tasks</TabsContent>
        <TabsContent value="done" forceMount asChild><section>Done tasks</section></TabsContent>
      </Views>
      <Switch ref={alerts} label="Alerts" name="alerts" value="yes" onCheckedChange={(checked: boolean) => checked} onClick={event => event.currentTarget.form} />
      <ToggleButton defaultPressed onPressedChange={(pressed: boolean) => pressed}>Focus</ToggleButton>
      <Slider ref={volume} label="Volume" name="volume" step={5} inverted onValueChange={(value: number) => value.toFixed()} />
      <Progress label="Upload" value={null} getValueLabel={(value, max) => \`\${value} of \${max}\`} />
      <OverflowMenu label="More" items={[{ id: 'edit', label: 'Edit' }]} onSelect={(id: string) => id} />
    </form>
  )
}
export const App = () => (
  <>
    <QuickEntry label="New task" onAdd={(text: string) => text}>
      <ChipGroup label="Due" value="none" items={[{ value: 'none', label: 'No date' }]} onValueChange={(value: 'none') => value} />
    </QuickEntry>
    <StatTile label="Today" value={3} href="/today" />
    <TaskList label="Tasks"><TaskRow title="Buy milk" onEdit={editable ? () => {} : undefined} /></TaskList>
    <DataTable label="Runs" data={[{ id: 'a', name: 'Build' }]} getRowId={run => run.id} columns={[{ id: 'name', header: 'Run', cell: run => run.name, sortValue: run => run.name }]} onSortChange={sort => sort?.direction} onRowOpen={run => run.name} />
    <Button asChild><a href="/">Home</a></Button>
    <Controls />
  </>
)
`)
  write('main.tsx', `import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './app'
createRoot(document.getElementById('root')!).render(<App />)
`)
  write('server.mjs', `import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { Button, CodeBlock, DataTable, Slider, Tabs, TabsContent, TabsList, TabsTrigger, TaskList, TaskRow } from '@filipgutica/react-ui'
import { Capture, SiteHeader, SiteNav } from '@filipgutica/react-ui/site'
const html = [
  createElement(TaskList, { label: 'Tasks' }, createElement(TaskRow, { title: 'Buy milk' })),
  createElement(SiteHeader, { project: 'react-ui' }),
  createElement(SiteNav, { label: 'Pages', groups: [{ items: [{ label: 'First page', href: '/' }] }] }),
  createElement(Capture, { label: 'Captures', items: [{ id: 'one', label: 'One', html: '<pre class="term">Capture one</pre>' }] }),
  createElement(CodeBlock, { language: 'sh', code: 'pnpm build' }),
  createElement(Button, { asChild: true }, createElement('a', { href: '/' }, 'Home page')),
  createElement(DataTable, { label: 'Runs', data: [{ id: 'b', name: 'Second run' }, { id: 'a', name: 'First run' }], getRowId: run => run.id, columns: [{ id: 'name', header: 'Run', cell: run => run.name, sortValue: run => run.name }], defaultSort: { id: 'name', direction: 'ascending' } }),
  createElement(Slider, { label: 'Volume', defaultValue: 40 }),
  createElement(Tabs, { defaultValue: 'a' }, createElement(TabsList, { label: 'Views' }, createElement(TabsTrigger, { value: 'a' }, 'A')), createElement(TabsContent, { value: 'a' }, 'Panel A')),
].map(element => renderToString(element)).join('')
for (const text of ['Buy milk', 'React UI', 'First page', 'Capture one', 'pnpm build', '>Home page</a>', 'value="40"', 'Panel A']) if (!html.includes(text)) throw new Error(\`Server rendering lost "\${text}"\`)
if (!(html.indexOf('First run') < html.indexOf('Second run'))) throw new Error('A server did not sort the table')
`)
  write('site.tsx', `import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/site.css'
import { createRoot } from 'react-dom/client'
import { CodeBlock } from '@filipgutica/react-ui'
import { SiteHeader, type SiteProjectId } from '@filipgutica/react-ui/site'
const project: SiteProjectId = 'react-ui'
createRoot(document.getElementById('root')!).render(<><SiteHeader project={project} /><CodeBlock language="ts" code="const a = 1" /></>)
`)
  run('pnpm', ['install', '--ignore-workspace', '--no-frozen-lockfile'])
  run('pnpm', ['exec', 'tsc'])
  run('pnpm', ['exec', 'vite', 'build', '--logLevel', 'error'])
  run('node', ['server.mjs'])
  const assets = () => readdirSync(join(app, 'dist/assets'))
  // The modules that a build ships, from its source maps.
  const shipped = () => assets().filter(name => name.endsWith('.js.map')).flatMap(name => JSON.parse(readFileSync(join(app, 'dist/assets', name), 'utf8')).sources)
  const buildPage = (entry) => {
    write('index.html', `<!doctype html><title>Consumer</title><div id="root"></div><script type="module" src="/${entry}"></script>`)
    run('pnpm', ['exec', 'vite', 'build', '--logLevel', 'error', '--sourcemap'])
    return shipped()
  }
  if (assets().some(name => name.startsWith('highlight'))) throw new Error('An app without a code block ships the highlighter')
  const css = readdirSync(join(app, 'dist/assets')).filter(name => name.endsWith('.css')).map(name => readFileSync(join(app, 'dist/assets', name), 'utf8')).join('')
  if (!css.includes('.fg-task-row') || !css.includes('--color-accent')) throw new Error('The build lost the stylesheets')
  buildPage('site.tsx')
  if (!assets().some(name => name.startsWith('highlight'))) throw new Error('The highlighter is not a chunk of its own')
  if (!assets().filter(name => name.endsWith('.css')).some(name => readFileSync(join(app, 'dist/assets', name), 'utf8').includes('.fg-site-header'))) throw new Error('The build lost site.css')
  const usesTanStack = sources => sources.some(source => source.includes('@tanstack/'))
  write('table.tsx', `import '@filipgutica/react-ui/styles.css'
import { createRoot } from 'react-dom/client'
import { Table } from '@filipgutica/react-ui'
createRoot(document.getElementById('root')!).render(<Table label="Runs"><tbody><tr><th scope="row">Build</th></tr></tbody></Table>)
`)
  if (usesTanStack(buildPage('table.tsx'))) throw new Error('An app with only Table ships TanStack Table')
  // The check above passes for nothing unless a build with a DataTable shows the library.
  if (!usesTanStack(buildPage('main.tsx'))) throw new Error('The source maps do not show TanStack Table')
  const isClient = file => /^['"]use client['"]/.test(readFileSync(join(app, 'node_modules/@filipgutica/react-ui/dist', file), 'utf8'))
  for (const file of ['components/tasks.js', 'components/data-table.js', 'components/app-header.js', 'charts/line-chart.js', 'charts/stacked-bar-chart.js', 'site/capture.js', 'site/site-nav.js']) if (!isClient(file)) throw new Error(`The build lost "use client" in ${file}`)
  // In a client module, a server component would get a reference in place of the boot script's text.
  for (const file of ['index.js', 'site/index.js', 'site/appearance-boot.js', 'site/projects.js']) if (isClient(file)) throw new Error(`${file} must work on a server`)
  // The theme entry is the only one that needs the design system, so the app above runs without it.
  write('theme.tsx', `import { applySemanticTheme, parseVsCodeTheme, type NormalizedTheme } from '@filipgutica/react-ui/theme'
const theme: NormalizedTheme = parseVsCodeTheme({ source: '{ "colors": { "editor.background": "#151515", "editor.foreground": "#eeeeee" } }', fileName: 'a.json' })
applySemanticTheme({ root: document.documentElement, theme })
`)
  write('theme.mjs', `import { parseVsCodeTheme } from '@filipgutica/react-ui/theme'
const { appearance } = parseVsCodeTheme({ source: '{ "colors": { "editor.background": "#151515", "editor.foreground": "#eeeeee" } }', fileName: 'a.json' })
if (appearance !== 'dark') throw new Error('The theme entry lost its mapper')
`)
  // Every build above ran without Recharts, which only the charts entry needs.
  if (readdirSync(join(app, 'node_modules/.pnpm')).some(name => name.startsWith('recharts@'))) throw new Error('The package installs Recharts in an app without charts')
  write('charts.tsx', `import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/charts.css'
import { createRoot } from 'react-dom/client'
import { LineChart, StackedBarChart } from '@filipgutica/react-ui/charts'
const data = [{ label: 'Week 9', closed: 3 }, { label: 'Week 10', closed: null }]
const series = [{ key: 'closed', label: 'Closed' }] as const
createRoot(document.getElementById('root')!).render(<><LineChart title="Closed" data={data} series={series} /><StackedBarChart title="Closed" data={data} series={series} orientation="horizontal" /></>)
`)
  run('pnpm', ['add', '--ignore-workspace', ...['@filipgutica/design-system', 'recharts', 'react-is'].map(name => pin(name).join('@'))])
  run('pnpm', ['exec', 'tsc'])
  run('node', ['theme.mjs'])
  if (!buildPage('charts.tsx').some(source => source.includes('/recharts/'))) throw new Error('The charts entry lost Recharts')
  if (!assets().filter(name => name.endsWith('.css')).some(name => readFileSync(join(app, 'dist/assets', name), 'utf8').includes('.fg-chart__plot'))) throw new Error('The build lost charts.css')
  console.log(`Consumer smoke passed with ${tarball}`)
} finally {
  rmSync(app, { recursive: true, force: true })
}
