import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'

import { Button, Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, Field, Input, OverflowMenu } from '@filipgutica/react-ui'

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
  return (
    <>
      <OverflowMenu label="Fixture menu" items={[{ id: 'one', label: 'One' }, { id: 'off', label: 'Off', disabled: true }, { id: 'edit', label: 'Edit' }]} onSelect={id => setOpen(id === 'edit')} />
      <button type="button">After the menu</button>
      <Dialog open={open} onOpenChange={() => setAsked(asked + 1)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader start={<Button variant="text" onClick={() => setOpen(false)}>Discard</Button>} end={<Button>Save</Button>}><DialogTitle>Unsaved</DialogTitle></DialogHeader>
          <DialogBody><Field label="Asked"><Input readOnly value={asked} /></Field></DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}

const name = new URLSearchParams(location.search).get('example')
const shown = Object.entries(examples).filter(([path]) => !name || path.endsWith(`/${name}.tsx`))
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shown.map(([path, { default: Example }]) => <Example key={path} />)}
    {name === 'stubborn' ? <Stubborn /> : null}
  </StrictMode>,
)
