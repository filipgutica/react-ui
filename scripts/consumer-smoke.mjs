// Installs the packed tarball in an empty app, as a consumer does, then typechecks, builds, and server-renders it.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const { devDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const app = mkdtempSync(join(tmpdir(), 'react-ui-consumer-'))
const run = (command, args, cwd = app) => execFileSync(command, args, { cwd, stdio: 'inherit' })
const write = (name, text) => writeFileSync(join(app, name), text)

try {
  // The caller's build is what ships, so do not run it again here.
  run('pnpm', ['pack', '--config.ignore-scripts=true', '--pack-destination', app], root)
  const tarball = readdirSync(app).find(name => name.endsWith('.tgz'))
  const pin = name => [name, devDependencies[name]]
  write('package.json', JSON.stringify({
    private: true,
    type: 'module',
    dependencies: { '@filipgutica/react-ui': `file:./${tarball}`, ...Object.fromEntries(['react', 'react-dom'].map(pin)) },
    devDependencies: Object.fromEntries(['@types/react', '@types/react-dom', 'typescript', 'vite'].map(pin)),
  }))
  write('tsconfig.json', JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, exactOptionalPropertyTypes: true, noEmit: true, types: ['vite/client'] },
    include: ['*.tsx'],
  }))
  write('index.html', '<!doctype html><title>Consumer</title><div id="root"></div><script type="module" src="/main.tsx"></script>')
  write('app.tsx', `import { Button, ChipGroup, QuickEntry, StatTile, TaskList, TaskRow } from '@filipgutica/react-ui'
const editable = false as boolean
export const App = () => (
  <>
    <QuickEntry label="New task" onAdd={(text: string) => text}>
      <ChipGroup label="Due" value="none" items={[{ value: 'none', label: 'No date' }]} onValueChange={(value: 'none') => value} />
    </QuickEntry>
    <StatTile label="Today" value={3} href="/today" />
    <TaskList label="Tasks"><TaskRow title="Buy milk" onEdit={editable ? () => {} : undefined} /></TaskList>
    <Button asChild><a href="/">Home</a></Button>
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
import { TaskList, TaskRow } from '@filipgutica/react-ui'
const html = renderToString(createElement(TaskList, { label: 'Tasks' }, createElement(TaskRow, { title: 'Buy milk' })))
if (!html.includes('Buy milk')) throw new Error('Server rendering lost the task')
`)
  run('pnpm', ['install', '--ignore-workspace', '--no-frozen-lockfile'])
  run('pnpm', ['exec', 'tsc'])
  run('pnpm', ['exec', 'vite', 'build', '--logLevel', 'error'])
  run('node', ['server.mjs'])
  const css = readdirSync(join(app, 'dist/assets')).filter(name => name.endsWith('.css')).map(name => readFileSync(join(app, 'dist/assets', name), 'utf8')).join('')
  if (!css.includes('.fg-task-row') || !css.includes('--color-accent')) throw new Error('The build lost the stylesheets')
  const client = readFileSync(join(app, 'node_modules/@filipgutica/react-ui/dist/components/tasks.js'), 'utf8')
  if (!/^['"]use client['"]/.test(client)) throw new Error('The build lost "use client"')
  console.log(`Consumer smoke passed with ${tarball}`)
} finally {
  rmSync(app, { recursive: true, force: true })
}
