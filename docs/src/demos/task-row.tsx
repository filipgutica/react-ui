import { TaskList, TaskRow } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function TaskRowDemo() {
  const [done, setDone] = useState(false)
  const [edits, setEdits] = useState(0)
  return (
    <TaskList label="Tasks">
      <TaskRow
        title="Buy milk"
        meta={edits > 0 ? `Edit pressed ${edits} times` : 'Today, 6:00 PM'}
        checked={done}
        onCheckedChange={setDone}
        onEdit={() => setEdits(edits + 1)}
      />
      <TaskRow title="Water the plants" defaultChecked />
    </TaskList>
  )
}
