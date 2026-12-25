import { ActionTaskRow, TaskList } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function ActionTaskRowDemo() {
  const [done, setDone] = useState(false)
  const [last, setLast] = useState('Swipe, hold, or right click')
  return (
    <TaskList label="Tasks with actions">
      <ActionTaskRow
        title="Book the dentist"
        meta={last}
        checked={done}
        onCheckedChange={setDone}
        items={[
          { id: 'toggle', label: done ? 'Reopen' : 'Complete' },
          { id: 'archive', label: 'Archive' },
        ]}
        swipeActions={['archive']}
        swipeRightAction="toggle"
        onAction={(id) => {
          if (id === 'toggle') setDone(!done)
          setLast(`Last action: ${id}`)
        }}
      />
    </TaskList>
  )
}
