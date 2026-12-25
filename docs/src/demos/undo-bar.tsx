import { Button, UndoBar } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function UndoBarDemo() {
  const [archived, setArchived] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" disabled={archived} onClick={() => { setArchived(true); setOpen(true) }}>
        {archived ? 'Archived' : 'Archive the list'}
      </Button>
      <UndoBar open={open} onOpenChange={setOpen} message="Archived the list" onUndo={() => setArchived(false)} />
    </>
  )
}
