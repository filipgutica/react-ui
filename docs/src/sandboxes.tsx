import {
  ActionTaskRow, Alert, AppHeader, Badge, BarList, Breadcrumbs, Button, Card, CardActions, CardBody, CardFooter, CardHeader, CardTitle, Change, Checkbox, ChipGroup, CodeBlock,
  CoverageStrip, DataTable, Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Example, Field,
  Figure, ImageViewer, InfoTip, Input, Kbd, OverflowMenu, Progress, QuickEntry, RadioCard, RadioCardGroup, Score, SearchField, SectionHeader, SegmentedControl, Select,
  Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger, Slider, Sparkline, StatCard, StatusLine, Surface, Switch, Table, Tabs, TabsContent, TabsList, TabsTrigger,
  TaskList, TaskRow, Textarea, ThreadRecord, ToggleButton, UndoBar,
} from '@filipgutica/react-ui'
import { FlowDiagram, Gauge, LineChart, StackedBarChart } from '@filipgutica/react-ui/charts'
import { Capture, CommandList, Prose, SiteAppearancePicker, SiteHeader, SiteNav, SkipLink, Steps } from '@filipgutica/react-ui/site'
import type { ReactElement } from 'react'

import { printAs } from './to-code.js'

export type Value = string | number | boolean

export interface Control<T = unknown> {
  label: string
  start: Value
  /** The component's own default. The sandbox leaves the prop out for it, and so does the code. */
  omit: Value
  options?: readonly string[]
  range?: readonly [min: number, max: number]
  /** Only for the type of the value that `draw` receives. */
  type?: T
}

const choose = <const T extends string>(label: string, options: readonly T[], omit: T, start: T = omit): Control<T | undefined> => ({ label, options, omit, start })
/** For a choice that a component requires. */
const needChoice = <const T extends string>(label: string, options: readonly [T, ...T[]]): Control<T> => ({ label, options, omit: NaN, start: options[0] })
const toggle = (label: string, start = false): Control<true | undefined> => ({ label, omit: false, start })
/** For a prop that is on by default. */
const toggleOff = (label: string): Control<false | undefined> => ({ label, omit: true, start: true })
const text = (label: string, start: string): Control<string | undefined> => ({ label, omit: '', start })
/** For text that a component requires, so an empty one stays in the code. */
const needText = (label: string, start: string): Control<string> => ({ label, omit: NaN, start })
const range = (label: string, min: number, max: number, start: number): Control<number> => ({ label, omit: NaN, start, range: [min, max] })

export interface Sandbox {
  controls: Readonly<Record<string, Control>>
  /** `set` changes a control from inside the preview. */
  draw: (values: never, set: (key: string, value: Value) => void) => ReactElement
  /** Which name to print for parts that Dialog and Sheet share. */
  prefix?: string
}

const sandbox = <C extends Record<string, Control>>(controls: C, draw: (values: { [K in keyof C]: C[K] extends Control<infer T> ? T : never }, set: (key: keyof C & string, value: Value) => void) => ReactElement, prefix?: string): Sandbox =>
  ({ controls, draw, ...prefix ? { prefix } : {} })

/** What a sandbox shows for the values of its controls. It leaves out a prop that has its default. */
export const drawSandbox = ({ controls, draw }: Sandbox, values: Readonly<Record<string, Value>>, set: (key: string, value: Value) => void = () => {}): ReactElement =>
  // Each sandbox's own controls make its values, so the two types always agree.
  draw(Object.fromEntries(Object.entries(controls).map(([key, { omit }]) => [key, values[key] === omit ? undefined : values[key]])) as never, set)

export const startValues = ({ controls }: Sandbox): Record<string, Value> => Object.fromEntries(Object.entries(controls).map(([key, { start }]) => [key, start]))

const size = choose('Size', ['sm', 'md', 'lg'], 'md')
const disabled = toggle('Disabled')
const tones = ['neutral', 'info', 'success', 'warning', 'danger'] as const

const picture = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 800 500\'%3E%3Crect width=\'800\' height=\'500\' fill=\'%23607d8b\'/%3E%3C/svg%3E'

interface Run { id: string, name: string, day: string, seconds: number }

const samples = {
  tsx: `const [open, setOpen] = useState(false)\n\nreturn <Button onClick={() => setOpen(true)}>Open</Button>`,
  json: '{\n  "name": "Aurora",\n  "dark": true\n}',
  css: '.page {\n  color: var(--color-text);\n}',
  bash: 'pnpm add @filipgutica/react-ui',
  text: 'Copy this line into your settings.',
}

export const sandboxes: Readonly<Record<string, Sandbox>> = {
  'button': sandbox(
    { variant: choose('Variant', ['primary', 'secondary', 'ghost', 'danger', 'text'], 'primary'), size, label: text('Label', 'Save changes'), loading: toggle('Loading'), disabled },
    ({ label, ...props }) => <Button {...props}>{label}</Button>,
  ),
  'overflow-menu': sandbox(
    { label: text('Label', 'More actions for Buy milk'), disabled },
    ({ label = '', disabled }) => <OverflowMenu label={label} disabled={disabled} items={[{ id: 'copy', label: 'Copy' }, { id: 'delete', label: 'Delete', tone: 'danger' }]} onSelect={() => {}} />,
  ),
  'field': sandbox(
    { label: needText('Label', 'Project name'), description: text('Description', 'Up to 40 characters'), error: text('Error', '') },
    ({ label, ...props }) => <Field label={label} {...props}><Input name="project" /></Field>,
  ),
  'input': sandbox(
    { type: choose('Type', ['text', 'email', 'password', 'date', 'time'], 'text'), size, placeholder: text('Placeholder', 'you@example.com'), invalid: toggle('Invalid'), disabled },
    props => <Input aria-label="Email" {...props} />,
  ),
  'search-field': sandbox(
    { label: text('Label', 'Search tasks'), shortcut: text('Shortcut', ''), size, disabled },
    ({ label = '', ...props }) => <SearchField label={label} placeholder={label} {...props} />,
  ),
  'select': sandbox(
    { size, invalid: toggle('Invalid'), disabled },
    props => <Select aria-label="Status" {...props}><option value="all">All statuses</option><option value="passed">Passed</option><option value="failed">Failed</option></Select>,
  ),
  'slider': sandbox(
    { label: text('Label', 'Confidence threshold'), step: range('Step', 1, 25, 5), size, disabled },
    ({ label = '', ...props }) => <Slider label={label} defaultValue={50} {...props} />,
  ),
  'textarea': sandbox(
    { rows: range('Rows', 2, 10, 4), invalid: toggle('Invalid'), disabled },
    props => <Textarea aria-label="Notes" {...props} />,
  ),
  'checkbox': sandbox(
    { label: text('Label', 'Include archived sessions'), size, round: toggle('Round'), disabled },
    ({ label, ...props }) => <Checkbox {...props}>{label}</Checkbox>,
  ),
  'chip-group': sandbox(
    { label: text('Label', 'Due'), disabled },
    ({ label = '', disabled }) => <ChipGroup label={label} disabled={disabled} defaultValue="none" items={[{ value: 'none', label: 'No date' }, { value: 'today', label: 'Today', detail: '5:00 PM' }]} />,
  ),
  'radio-card': sandbox(
    { disabled },
    ({ disabled }) => (
      <RadioCardGroup aria-label="Plan" defaultValue="solo" disabled={disabled}>
        <RadioCard value="solo">Solo</RadioCard>
        <RadioCard value="team">Team</RadioCard>
      </RadioCardGroup>
    ),
  ),
  'segmented-control': sandbox(
    { label: text('Label', 'View'), size, disabled },
    ({ label = '', ...props }) => <SegmentedControl label={label} defaultValue="list" items={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'map', label: 'Map' }]} {...props} />,
  ),
  'switch': sandbox(
    { label: text('Label', 'Email notifications'), description: text('Description', 'Receive updates about your account.'), size, disabled },
    props => <Switch {...props} />,
  ),
  'toggle-button': sandbox(
    { label: text('Label', 'Focus mode'), description: text('Description', 'Hides finished tasks'), size, disabled },
    ({ label, ...props }) => <ToggleButton {...props}>{label}</ToggleButton>,
  ),
  'alert': sandbox({ tone: choose('Tone', tones, 'neutral', 'success'), message: text('Message', 'The theme was imported.') }, ({ tone, message }) => <Alert tone={tone}>{message}</Alert>),
  'change': sandbox({ direction: choose('Direction', ['up', 'down'], 'up'), tone: choose('Tone', ['neutral', 'good', 'bad'], 'neutral', 'good'), label: text('Label', '17%') }, ({ label, ...props }) => <Change {...props}>{label}</Change>),
  'badge': sandbox({ tone: choose('Tone', tones, 'neutral', 'info'), label: text('Label', 'Queued') }, ({ tone, label }) => <Badge tone={tone}>{label}</Badge>),
  'progress': sandbox(
    { label: text('Label', 'Import'), value: range('Value', 0, 100, 60), unknown: toggle('Amount not known') },
    ({ label = '', value, unknown }) => <Progress label={label} value={unknown ? null : value} />,
  ),
  'score': sandbox({ score: range('Score', 0, 5, 2), max: range('Highest', 1, 5, 3) }, props => <Score {...props} />),
  'dialog': sandbox(
    { title: text('Title', 'Remove the theme?'), description: text('Description', 'This cannot be undone.'), showCloseButton: toggleOff('Close button') },
    ({ title, description, showCloseButton }) => (
      <Dialog>
        <DialogTrigger asChild><Button variant="secondary">Open dialog</Button></DialogTrigger>
        <DialogContent showCloseButton={showCloseButton}>
          <DialogHeader><DialogTitle>{title}</DialogTitle>{description ? <DialogDescription>{description}</DialogDescription> : null}</DialogHeader>
          <DialogBody>It leaves this browser only.</DialogBody>
          <DialogFooter><DialogClose asChild><Button>Done</Button></DialogClose></DialogFooter>
        </DialogContent>
      </Dialog>
    ),
  ),
  'image-viewer': sandbox(
    { title: text('Title', 'Sample picture') },
    ({ title = '' }) => <ImageViewer title={title} src={picture} alt="A grey field" width={800} height={500} trigger={<Button variant="secondary">Open picture</Button>} />,
  ),
  'sheet': sandbox(
    { side: choose('Side', ['right', 'left', 'top', 'bottom'], 'right'), title: text('Title', 'Filters') },
    ({ side, title }) => (
      <Sheet>
        <SheetTrigger asChild><Button variant="secondary">Open sheet</Button></SheetTrigger>
        <SheetContent side={side}>
          <SheetHeader><SheetTitle>{title}</SheetTitle></SheetHeader>
          <SheetBody>Filters or details go here.</SheetBody>
        </SheetContent>
      </Sheet>
    ),
    'Sheet',
  ),
  'card': sandbox(
    { title: text('Title', 'Session summary'), action: toggle('Action', true), footer: text('Footer', 'Updated just now') },
    ({ title, action, footer }) => (
      <Card>
        <CardHeader><CardTitle>{title}</CardTitle>{action ? <CardActions><Button variant="ghost" size="sm">View</Button></CardActions> : null}</CardHeader>
        <CardBody>12 tool calls across 4 turns.</CardBody>
        {footer ? <CardFooter>{footer}</CardFooter> : null}
      </Card>
    ),
  ),
  'surface': sandbox(
    { padding: choose('Padding', ['none', 'compact', 'default'], 'default'), text: needText('Text', 'Last checked at 9:41.') },
    ({ text, ...props }) => <Surface {...props}>{text}</Surface>,
  ),
  'code-block': sandbox(
    { language: choose('Language', ['tsx', 'json', 'css', 'bash', 'text'], 'text', 'tsx'), variant: choose('Variant', ['default', 'compact'], 'default'), title: text('Title', ''), lineNumbers: toggle('Line numbers'), wrap: toggle('Wrap lines'), copyable: toggleOff('Copy button') },
    props => <CodeBlock code={samples[props.language ?? 'text']} {...props} />,
  ),
  'example': sandbox(
    { caption: text('Caption', 'A button for an action that can be undone.') },
    ({ caption }) => <Example language="tsx" code="<Button>Save draft</Button>" caption={caption}><Button>Save draft</Button></Example>,
  ),
  'figure': sandbox(
    { caption: text('Caption', 'Tasks finished each day'), number: range('Number', 1, 9, 1) },
    props => <Figure {...props}>Mon 3, Tue 5, Wed 6</Figure>,
  ),
  'kbd': sandbox({ keyName: text('Key', 'Esc') }, ({ keyName }) => <Kbd>{keyName}</Kbd>),
  'tabs': sandbox(
    { label: text('Label', 'Tasks by state'), size: choose('Size', ['sm', 'md'], 'md') },
    ({ label = '', size }) => (
      <Tabs defaultValue="open">
        <TabsList label={label} size={size}><TabsTrigger value="open">Open</TabsTrigger><TabsTrigger value="done">Done</TabsTrigger></TabsList>
        <TabsContent value="open">Three open tasks</TabsContent>
        <TabsContent value="done">Fourteen finished tasks</TabsContent>
      </Tabs>
    ),
  ),
  'action-task-row': sandbox(
    { title: text('Title', 'Book the dentist'), swipes: toggle('Swipes', true), disabled },
    ({ title = '', swipes, disabled }) => (
      <TaskList label="Tasks">
        <ActionTaskRow
          title={title}
          disabled={disabled}
          items={[{ id: 'toggle', label: 'Complete' }, { id: 'archive', label: 'Archive' }]}
          swipeActions={swipes && ['archive']}
          swipeRightAction={swipes && 'toggle'}
          onAction={() => {}}
        />
      </TaskList>
    ),
  ),
  'quick-entry': sandbox(
    { label: text('Label', 'New task'), addLabel: text('Button', 'Add'), busy: toggle('Busy') },
    ({ label = '', ...props }) => <QuickEntry label={label} placeholder={label} onAdd={() => {}} {...props} />,
  ),
  'app-header': sandbox(
    { brand: needText('Name', 'Workshop desk'), many: toggle('Six pages') },
    ({ brand, many }) => <AppHeader brand={brand} brandHref="#/sandbox/app-header" navLabel="Example pages" links={[{ label: 'Overview', href: '#/sandbox/app-header', current: true }, { label: 'Requests', href: '#/sandbox/section-header' }, ...many ? [{ label: 'Workshops', href: '#/sandbox/card' }, { label: 'Equipment', href: '#/sandbox/table' }, { label: 'Reports', href: '#/sandbox/line-chart' }, { label: 'Settings', href: '#/sandbox/switch' }] : []]} />,
  ),
  'section-header': sandbox(
    { title: needText('Title', 'Open requests'), meta: text('Meta', '1 to 7 March'), action: toggle('Action', true), status: toggle('Status', true) },
    ({ action, status, ...props }) => <SectionHeader actions={action && <Button size="sm" variant="secondary">Export</Button>} {...props}>{status && <StatusLine tone="info">Two workshops reported today.</StatusLine>}</SectionHeader>,
  ),
  'status-line': sandbox(
    { tone: needChoice('Tone', ['success', 'info', 'warning', 'danger']), message: text('Message', 'All three workshops reported today.') },
    ({ tone, message }) => <StatusLine tone={tone}>{message}</StatusLine>,
  ),
  'sparkline': sandbox(
    { label: needText('Name', 'Daily, 1 to 7 March'), kind: choose('Kind', ['line', 'bar'], 'line'), gap: toggle('Gap', true), marked: toggle('Mark a day') },
    ({ gap, marked, ...props }) => <Sparkline values={[3, 4, gap ? null : 2, 0, 5, 6, 7]} marked={marked && 5} {...props} />,
  ),
  'coverage-strip': sandbox(
    { label: needText('Label', 'North, 1 to 7 March'), missing: toggle('Missing days', true) },
    ({ label, missing }) => <CoverageStrip label={label} values={[null, true, !missing, true, true, !missing, true]} />,
  ),
  'bar-list': sandbox(
    { label: needText('Label', 'By workshop'), shown: needChoice('Selected', ['all', 'north', 'tools', 'annex']), total: toggle('Total', true), emptyLabel: text('Empty label', '') },
    ({ shown, total, ...props }, set) => <BarList value={shown} onValueChange={next => set('shown', next)} total={total && { value: 'all', label: 'All workshops', amount: 34 }} items={[{ value: 'north', label: 'North', amount: 28 }, { value: 'tools', label: 'Tools', amount: 6 }, { value: 'annex', label: 'Annex', amount: null }]} {...props} />,
  ),
  'info-tip': sandbox(
    { label: needText('Label', 'About requests closed') },
    props => <InfoTip {...props}>A request counts on the day its last item came back.</InfoTip>,
  ),
  'line-chart': sandbox(
    { title: needText('Title', 'Requests closed'), value: text('Figure', ''), context: text('Context', ''), info: text('Explanation', ''), note: text('Note', ''), second: toggle('Second line', true), gap: toggle('Gap', true) },
    ({ second, gap, ...props }) => second
      ? <LineChart series={[{ key: 'north', label: 'North' }, { key: 'south', label: 'South' }]} data={[{ label: 'Week 7', north: 11, south: 5 }, { label: 'Week 8', north: 6, south: gap ? null : 7 }, { label: 'Week 9', north: 9, south: 12 }]} {...props} />
      : <LineChart series={[{ key: 'north', label: 'North' }]} data={[{ label: 'Week 7', north: 11 }, { label: 'Week 8', north: gap ? null : 6 }, { label: 'Week 9', north: 9 }]} {...props} />,
  ),
  'stacked-bar-chart': sandbox(
    { title: needText('Title', 'Requests'), orientation: choose('Direction', ['vertical', 'horizontal'], 'vertical'), note: text('Note', '') },
    props => <StackedBarChart series={[{ key: 'closed', label: 'Closed' }, { key: 'open', label: 'Open' }]} data={[{ label: 'North', closed: 28, open: 9 }, { label: 'South', closed: 24, open: 7 }]} {...props} />,
  ),
  'flow-diagram': sandbox(
    { title: needText('Title', 'Loans'), missing: toggle('No data for one link'), late: toggle('Second colour', true), value: text('Figure', ''), note: text('Note', '') },
    ({ missing, late, ...props }) => (
      <FlowDiagram
        columns={[
          { label: 'Workshop', nodes: [{ id: 'north', label: 'North' }, { id: 'south', label: 'South' }] },
          { label: 'Result', nodes: [{ id: 'on-time', label: 'On time' }, { id: 'late', label: 'Late', slot: late && 2 }] },
        ]}
        links={[{ source: 'north', target: 'on-time', value: 41 }, { source: 'north', target: 'late', value: 7 }, { source: 'south', target: 'on-time', value: 20 }, { source: 'south', target: 'late', value: missing ? null : 3 }]}
        {...props}
      />
    ),
  ),
  'gauge': sandbox(
    { label: needText('Label', 'Shelf space'), value: range('Value', -20, 220, 142), known: toggle('Measured', true) },
    ({ label, value, known }) => <Gauge label={label} value={known ? value : null} max={200} />,
  ),
  'stat-card': sandbox(
    { label: text('Label', 'Today'), value: range('Value', 0, 20, 5), change: text('Change', ''), context: text('Context', '2 overdue'), current: toggle('Current'), sparkline: choose('Sparkline', ['none', 'line', 'bar'], 'line', 'none') },
    ({ label = '', change, sparkline, ...props }) => <StatCard label={label} href="#/sandbox/stat-card" change={change && <Change direction="up">{change}</Change>} sparkline={sparkline === undefined || sparkline === 'none' ? undefined : { kind: sparkline, label: 'Daily, 1 to 7 March', labels: ['Mar 1', 'Mar 2', 'Mar 3', 'Mar 4', 'Mar 5', 'Mar 6', 'Mar 7'], values: [3, 4, 2, 0, 5, 6, 5] }} {...props} />,
  ),
  'task-row': sandbox(
    { title: text('Title', 'Buy milk'), meta: text('Meta', 'Today, 6:00 PM'), note: text('Note', ''), disabled },
    ({ title = '', ...props }) => <TaskList label="Tasks"><TaskRow title={title} onEdit={() => {}} {...props} /></TaskList>,
  ),
  'capture': sandbox(
    { label: needText('Label', 'Commands'), command: text('Command', 'demo list'), second: toggle('Second capture', true) },
    ({ label, command, second }) => <Capture label={label} items={[{ id: 'list', label: 'List', command, html: '<pre class="term">main   <span class="tf2">clean</span></pre>' }, ...second ? [{ id: 'clean', label: 'Clean', html: '<pre class="term">Nothing to remove</pre>' }] : []]} />,
  ),
  'command-list': sandbox(
    { copyable: toggleOff('Copy buttons'), commandHeader: text('Command header', '') },
    props => <CommandList items={[{ command: 'pnpm build', description: 'Builds the package' }, { command: 'pnpm test', description: 'Runs the unit tests' }]} {...props} />,
  ),
  'site-header': sandbox(
    { project: choose('Project', ['react-ui', 'filip-stack', 'design-system'], 'annoterm' as never, 'react-ui'), links: toggle('Links', true) },
    ({ project = 'react-ui', links }) => <SiteHeader project={project} links={links && [{ label: 'Guide', href: '#/sandbox/site-header', current: true }]} />,
  ),
  'undo-bar': sandbox(
    { message: needText('Message', 'Archived the list'), undoLabel: text('Undo label', ''), open: toggle('Open', true) },
    ({ open = false, ...props }) => <UndoBar open={open} onOpenChange={() => {}} onUndo={() => {}} {...props} />,
  ),
  'breadcrumbs': sandbox(
    { label: needText('Label', 'Example breadcrumb'), page: needText('Current page', 'Breadcrumbs'), deep: toggle('Another level', true) },
    ({ label, page, deep }) => <Breadcrumbs label={label} items={[{ label: 'React UI', href: '#/' }, ...deep ? [{ label: 'Card', href: '#/components/card' }] : [], { label: page }]} />,
  ),
  'table': sandbox(
    { label: needText('Label', 'Recent runs'), time: toggle('Time column', true) },
    ({ label, time }) => (
      <Table label={label}>
        <thead><tr><th scope="col">Run</th><th scope="col">Result</th>{time && <th scope="col">Time</th>}</tr></thead>
        <tbody><tr><th scope="row">Build</th><td><Badge tone="success">Passed</Badge></td>{time && <td>42 s</td>}</tr></tbody>
      </Table>
    ),
  ),
  'thread-record': sandbox(
    { freshness: choose('Freshness', ['saved', 'streamed', 'stale', 'partial'], 'saved'), label: text('Label', 'Thread record'), headingLevel: choose('Heading level', ['2', '3'], '2') },
    ({ headingLevel, ...props }) => (
      <ThreadRecord
        record={{
          schema: 1, environmentId: 'demo', threadId: 'export', revision: 2, updatedAt: '2026-10-15T09:24:00.000Z',
          entries: [
            { id: 'export', kind: 'prompt', at: '2026-10-15T09:00:00.000Z', title: 'Export the visible columns' },
            { id: 'columns', kind: 'plan-change', at: '2026-10-15T09:01:00.000Z', title: 'Read the column selection', status: 'done', refs: { messageId: 'export' } },
            { id: 'write', kind: 'plan-change', at: '2026-10-15T09:01:00.000Z', title: 'Write the file', status: 'running', refs: { messageId: 'export' } },
          ],
        }}
        headingLevel={headingLevel === '3' ? 3 : undefined}
        {...props}
      />
    ),
  ),
  'data-table': sandbox(
    { label: needText('Label', 'Recent runs'), sortable: toggle('Sortable', true), grouped: toggle('Groups'), pages: toggle('Pages'), loading: toggle('Loading'), opens: toggle('Rows open', true), selected: toggle('Open row', true) },
    ({ label, sortable, grouped, pages, loading, opens, selected }) => (
      <DataTable
        label={label}
        data={[{ id: 'build', name: 'Build', day: 'Today', seconds: 42 }, { id: 'tests', name: 'Browser tests', day: 'Today', seconds: 118 }, { id: 'docs', name: 'Docs', day: 'Yesterday', seconds: 9 }]}
        getRowId={printAs('row => row.id', (row: Run) => row.id)}
        columns={[
          { id: 'name', header: 'Run', cell: printAs('row => row.name', (row: Run) => row.name), sortValue: sortable && printAs('row => row.name', (row: Run) => row.name) },
          { id: 'time', header: 'Seconds', cell: printAs('row => row.seconds', (row: Run) => row.seconds), sortValue: sortable && printAs('row => row.seconds', (row: Run) => row.seconds), numeric: true },
        ]}
        groupBy={grouped && printAs('row => ({ id: row.day, label: row.day })', (row: Run) => ({ id: row.day, label: row.day }))}
        pageSize={pages && 2}
        loading={loading}
        selectedId={selected && 'tests'}
        onRowOpen={opens && (() => {})}
      />
    ),
  ),
  'appearance-picker': sandbox(
    { value: needChoice('Value', ['system', 'light', 'dark']), size: choose('Size', ['sm', 'md', 'lg'], 'lg') },
    (props, set) => <SiteAppearancePicker label="Example color theme" onValueChange={value => set('value', value)} {...props} />,
  ),
  'prose': sandbox(
    { heading: needText('Heading', 'Before you start'), body: needText('Text', 'Prose keeps lines short enough to read.'), list: toggle('List', true) },
    ({ heading, body, list }) => <Prose><h3>{heading}</h3><p>{body}</p>{list && <ul><li>Use it around an article.</li><li>Components inside it keep their own type.</li></ul>}</Prose>,
  ),
  'site-nav': sandbox(
    { label: needText('Label', 'Example pages'), group: text('Group', 'Actions'), find: toggle('Find') },
    ({ label, group, find }) => (
      <SiteNav
        label={label}
        groups={[{ items: [{ label: 'Site navigation', href: '#/sandbox/site-nav', current: true }] }, { label: group, items: [{ label: 'Button', href: '#/components/button' }] }]}
        find={find && { label: 'Find an example' }}
      />
    ),
  ),
  'skip-link': sandbox(
    { children: text('Text', '') },
    props => <><p>Move focus here with Tab to show the link.</p><SkipLink {...props} /></>,
  ),
  'steps': sandbox(
    { first: needText('First step', 'Install the package'), second: needText('Second step', 'Load the styles') },
    ({ first, second }) => <Prose><Steps><li><h3>{first}</h3><p>Use your package manager.</p></li><li><h3>{second}</h3><p>Import both stylesheets once.</p></li></Steps></Prose>,
  ),
}
