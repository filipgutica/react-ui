import { QuickEntry } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function QuickEntryDemo() {
  const [added, setAdded] = useState<string[]>([])
  return (
    <>
      <QuickEntry label="New item" placeholder="New item" onAdd={text => setAdded([...added, text])} />
      <p role="status">{added.length > 0 ? `Added ${added.join(', ')}` : 'Press Enter to add, then keep typing.'}</p>
    </>
  )
}
