import {
  Button, ChipGroup, Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  Field, Input, OverflowMenu, QuickEntry, SearchField, TaskList, TaskRow, UndoBar,
} from '@filipgutica/react-ui'
import { useRef, useState } from 'react'

interface Task { id: number, title: string, due: string, done: boolean, failed?: boolean }

// The app owns dates. These are fixed so the example always reads the same.
const due = [
  { value: 'none', label: 'No date', detail: 'Whenever' },
  { value: 'today', label: 'Today', detail: '6:00 PM' },
  { value: 'tomorrow', label: 'Tomorrow', detail: 'Fri, 9:00 AM' },
] as const
type Due = typeof due[number]['value']

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, title: 'Buy milk', due: 'Today, 6:00 PM', done: false },
    { id: 2, title: 'Book the dentist', due: '', done: false, failed: true },
  ])
  const [preset, setPreset] = useState<Due>('none')
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<Task | null>(null)
  const [completed, setCompleted] = useState<Task | null>(null)

  const update = (id: number, change: Partial<Task>) => setTasks(all => all.map(task => task.id === id ? { ...task, ...change } : task))
  const find = (text: string) => {
    setQuery(text)
    setAdded('')
  }
  const term = query.trim()
  const shown = tasks.filter(({ title }) => title.toLowerCase().includes(term.toLowerCase()))
  const unmatched = term !== '' && shown.length === 0
  let message = ''
  if (unmatched) message = `No tasks match “${term}”.`
  else if (tasks.length === 0) message = 'No tasks.'
  else if (tasks.some(({ title }) => title === added)) message = `Added ${added}.`

  return (
    <>
      <QuickEntry
        label="New task"
        placeholder="New task"
        onAdd={(title) => {
          const { value, label, detail } = due.find(item => item.value === preset)!
          setTasks(all => [...all, { id: Date.now(), title, due: value === 'none' ? '' : `${label}, ${detail}`, done: false }])
          setPreset('none')
          // A search would hide the new task.
          setQuery('')
          setAdded(title)
        }}
      >
        <ChipGroup label="Due" items={due} value={preset} onValueChange={setPreset} />
      </QuickEntry>
      <SearchField ref={search} label="Search tasks" placeholder="Search tasks" value={query} onValueChange={find} />
      <TaskList label="Tasks">
        {shown.map(task => (
          <TaskRow
            key={task.id}
            title={task.title}
            meta={task.due}
            checked={task.done}
            onCheckedChange={(done) => {
              update(task.id, { done })
              setCompleted(done ? task : null)
            }}
            onEdit={() => setEditing(task)}
            actions={(
              <OverflowMenu
                label={`More actions for ${task.title}`}
                items={[{ id: 'edit', label: 'Edit' }, { id: 'delete', label: 'Delete', tone: 'danger' }]}
                onSelect={id => id === 'edit' ? setEditing(task) : setTasks(all => all.filter(other => other.id !== task.id))}
              />
            )}
            note={task.failed ? <>Not saved <Button size="sm" variant="secondary" onClick={() => update(task.id, { failed: false })}>Retry</Button></> : null}
          />
        ))}
      </TaskList>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', overflowWrap: 'anywhere' }}>
        {/* It stays on the page, so a screen reader hears each new message. */}
        <span role="status">{message}</span>
        {unmatched && <Button variant="secondary" onClick={() => { find(''); search.current?.focus() }}>Clear search</Button>}
      </div>
      <UndoBar
        open={completed !== null}
        onOpenChange={open => { if (!open) setCompleted(null) }}
        message={`Completed ${completed?.title ?? ''}`}
        onUndo={() => { if (completed) update(completed.id, { done: false }) }}
      />
      <Dialog open={editing !== null} onOpenChange={open => { if (!open) setEditing(null) }}>
        <DialogContent avoidKeyboard>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const title = String(new FormData(event.currentTarget).get('title')).trim()
              if (editing && title) update(editing.id, { title })
              setEditing(null)
            }}
          >
            <DialogHeader><DialogTitle>Edit task</DialogTitle></DialogHeader>
            <DialogBody><Field label="Title"><Input name="title" defaultValue={editing?.title} /></Field></DialogBody>
            <DialogFooter>
              <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
