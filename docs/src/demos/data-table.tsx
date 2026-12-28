import { DataTable, OverflowMenu } from '@filipgutica/react-ui'
import { useState } from 'react'

const runs = [
  { id: 'r5', name: 'Browser tests', day: 'Today', finished: 5, seconds: 118 },
  { id: 'r4', name: 'Build', day: 'Today', finished: 4, seconds: 42 },
  { id: 'r3', name: 'Docs', day: 'Yesterday', finished: 3, seconds: 9 },
  { id: 'r2', name: 'Release', day: 'Yesterday', finished: 2, seconds: null },
  { id: 'r1', name: 'Build', day: 'Yesterday', finished: 1, seconds: 45 },
]

export default function DataTableDemo() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <DataTable
      label="Runs by day"
      data={runs}
      getRowId={run => run.id}
      groupBy={run => ({ id: run.day, label: run.day })}
      columns={[
        { id: 'name', header: 'Run', cell: run => run.name, sortValue: run => run.name },
        { id: 'day', header: 'Day', cell: run => run.day, sortValue: run => run.finished, descendingFirst: true, keepsGroups: true },
        { id: 'time', header: 'Seconds', cell: run => run.seconds, sortValue: run => run.seconds, numeric: true },
        { id: 'menu', header: 'Actions', headerHidden: true, width: '3rem', cell: run => <OverflowMenu label={`More actions for ${run.name}`} items={[{ id: 'log', label: 'Copy log' }, { id: 'again', label: 'Run again' }]} onSelect={() => {}} /> },
      ]}
      selectedId={open}
      onRowOpen={run => setOpen(run.id)}
    />
  )
}
