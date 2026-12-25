import { ActionTaskRow, TaskList, UndoBar } from '@filipgutica/react-ui'
import { useState } from 'react'

interface Task { id: number, title: string, done: boolean, archived: boolean }

export default function TaskActions() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, title: 'Water the plants', done: false, archived: false },
    { id: 2, title: 'Call the plumber', done: false, archived: false },
    { id: 3, title: 'Return the library books', done: true, archived: false },
  ])
  const [last, setLast] = useState<{ message: string, before: Task } | null>(null)
  const [status, setStatus] = useState('')

  const change = (task: Task, verb: string, next: Partial<Task>) => {
    setTasks(all => all.map(other => other.id === task.id ? { ...other, ...next } : other))
    setLast({ message: `${verb} ${task.title}`, before: task })
  }
  const run = (task: Task, id: string) => {
    if (id === 'edit') setStatus(`Editing ${task.title}`)
    if (id === 'toggle') change(task, task.done ? 'Reopened' : 'Completed', { done: !task.done })
    if (id === 'archive') change(task, 'Archived', { archived: true })
  }

  return (
    <>
      <TaskList label="Tasks with actions">
        {tasks.filter(task => !task.archived).map(task => (
          <ActionTaskRow
            key={task.id}
            title={task.title}
            checked={task.done}
            onCheckedChange={() => run(task, 'toggle')}
            onEdit={() => run(task, 'edit')}
            items={[
              { id: 'edit', label: 'Edit' },
              { id: 'toggle', label: task.done ? 'Reopen' : 'Complete' },
              { id: 'archive', label: 'Archive' },
            ]}
            swipeActions={['archive']}
            swipeRightAction="toggle"
            onAction={id => run(task, id)}
          />
        ))}
      </TaskList>
      <p role="status">{status}</p>
      <UndoBar
        open={last !== null}
        onOpenChange={open => { if (!open) setLast(null) }}
        message={last?.message ?? ''}
        onUndo={() => { if (last) setTasks(all => all.map(task => task.id === last.before.id ? last.before : task)) }}
      />
    </>
  )
}
