import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/charts.css'
import '@filipgutica/react-ui/site.css'
import { SiteNav } from '@filipgutica/react-ui/site'
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'

import { Button, Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, Field, Input, OverflowMenu, TaskList, TaskRow } from '@filipgutica/react-ui'

import { Analytics } from './analytics.js'
import { Dashboard } from './dashboard.js'
import { DataTablePage } from './data-table.js'
import { FlowPair } from './flow-pair.js'
import { Motion } from './motion.js'
import { Narrow } from './narrow.js'
import { ThreadRecordPage } from './thread-record.js'

declare global {
  interface Window { violations: string[] }
}
window.violations = []
document.addEventListener('securitypolicyviolation', event => window.violations.push(event.violatedDirective))

const examples = import.meta.glob<{ default: ComponentType }>('../../docs/src/examples/*.tsx', { eager: true })

// A dialog that refuses to close, opened from a menu, with a control the caller focuses.
function Stubborn() {
  const [open, setOpen] = useState(false)
  const [asked, setAsked] = useState(0)
  const [text, setText] = useState('')
  const [moved, setMoved] = useState(false)
  const title = useRef<HTMLInputElement>(null)
  const after = useRef<HTMLButtonElement>(null)
  return (
    <>
      <OverflowMenu label="Fixture menu" items={[{ id: 'one', label: 'One' }, { id: 'off', label: 'Off', disabled: true }, { id: 'edit', label: 'Edit' }]} onSelect={id => setOpen(id === 'edit')} />
      <button type="button" ref={after}>After the menu</button>
      <Input aria-label="Search" />
      <Button hidden>Hidden</Button>
      <TaskList label="Fixture tasks"><TaskRow title="Call Sam" disabled note={<><span>Not saved</span> <Button size="sm" variant="secondary">Retry</Button></>} /></TaskList>
      <Dialog open={open} onOpenChange={() => setAsked(asked + 1)}>
        <DialogContent showCloseButton={false} initialFocusRef={text ? undefined : title} finalFocusRef={moved ? after : undefined}>
          <DialogHeader start={<Button variant="text" onClick={() => setOpen(false)}>Discard</Button>} end={<Button>Save</Button>}><DialogTitle>Unsaved</DialogTitle></DialogHeader>
          <DialogBody><OverflowMenu label="Dialog menu" items={[{ id: 'one', label: 'Inside' }]} onSelect={() => {}} />
            <Field label="Asked"><Input readOnly value={asked} /></Field>
            <Field label="Title"><Input ref={title} value={text} onChange={event => setText(event.currentTarget.value)} /></Field>
            <Button onClick={() => { setMoved(true); setOpen(false) }}>Move on</Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Pages behind a hash router that moves no focus of its own.
function Pages() {
  const [hash, setHash] = useState(location.hash)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const follow = () => setHash(location.hash)
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  const items = ['First', 'Second'].map(label => ({ label, href: `#/${label.toLowerCase()}`, current: hash === `#/${label.toLowerCase()}` }))
  return (
    <>
      <SiteNav label="Pages" groups={[{ items }]} find={{ label: 'Find a page' }} destinationRef={heading} />
      <h1 key={hash} ref={heading} tabIndex={-1}>{items.find(item => item.current)?.label ?? 'Start'}</h1>
    </>
  )
}

const name = new URLSearchParams(location.search).get('example')
const shown = Object.entries(examples).filter(([path]) => !name || path.endsWith(`/${name}.tsx`))
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shown.map(([path, { default: Example }]) => <Example key={path} />)}
    {name === 'stubborn' ? <Stubborn /> : null}
    {name === 'pages' ? <Pages /> : null}
    {name === 'analytics' ? <Analytics /> : null}
    {name === 'dashboard' ? <Dashboard /> : null}
    {name === 'flow-pair' ? <FlowPair /> : null}
    {name === 'data-table' ? <DataTablePage /> : null}
    {name === 'motion' ? <Motion /> : null}
    {name === 'narrow' ? <Narrow /> : null}
    {name === 'thread-record' ? <ThreadRecordPage /> : null}
    {name === 'thread-record-long' ? <ThreadRecordPage longest /> : null}
  </StrictMode>,
)
