import { DataTable, SearchField, SegmentedControl } from '@filipgutica/react-ui'
import type { DataTableColumn } from '@filipgutica/react-ui'
import { useState } from 'react'

interface Loan { id: string, item: string, workshop: string, days: number }

const items = ['Torque wrench', 'Belt sander', 'Heat gun', 'Router table', 'Drill press', 'Laser level', 'Band saw']
const workshops = ['North', 'South', 'East']
const loans = Array.from({ length: 48 }, (_, index): Loan => ({ id: `loan-${index}`, item: `${items[(index * 3) % items.length]!} ${index + 1}`, workshop: workshops[index % workshops.length]!, days: (index * 5) % 13 + 1 }))

const columns: DataTableColumn<Loan>[] = [
  { id: 'item', header: 'Item', cell: loan => loan.item, sortValue: loan => loan.item },
  { id: 'workshop', header: 'Workshop', cell: loan => loan.workshop, sortValue: loan => loan.workshop },
  { id: 'days', header: 'Days out', cell: loan => loan.days, sortValue: loan => loan.days, descendingFirst: true, numeric: true },
]

// The page holds only a part of the loans, so it cannot sort them.
const unsorted = columns.map(({ id, header, cell, numeric }) => ({ id, header, cell, numeric }))

/** Finds and pages records that the page holds. */
function Pages() {
  const [filter, setFilter] = useState('')
  const [returned, setReturned] = useState<readonly string[]>([])
  return (
    <>
      <SearchField label="Find a loan" placeholder="Find a loan" value={filter} onValueChange={setFilter} />
      <DataTable
        label="Loans in pages"
        data={loans}
        getRowId={loan => loan.id}
        columns={columns}
        filter={filter}
        filterText={loan => `${loan.item} ${loan.workshop}`}
        noMatches="No loan matches. Try a shorter word."
        pageSize={8}
        rowActions={{
          label: loan => `Actions for ${loan.item}`,
          items: loan => returned.includes(loan.id) ? [] : [{ id: 'return', label: 'Mark as returned' }],
          onSelect: (_, loan) => setReturned(ids => [...ids, loan.id]),
        }}
      />
    </>
  )
}

/** Loads records in parts, as from a server. The first try for the second part fails. */
function Parts() {
  const [count, setCount] = useState(8)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const load = () => {
    setLoading(true)
    setError('')
    setTimeout(() => {
      setLoading(false)
      if (failed) setCount(now => now + 8)
      else setError('The next loans did not load.')
      setFailed(true)
    }, 600)
  }
  return <DataTable label="Loans in parts" data={loans.slice(0, count)} total={loans.length} getRowId={loan => loan.id} columns={unsorted} loading={loading} error={error} onLoadMore={load} />
}

export default function RecordsExample() {
  const [kind, setKind] = useState<'pages' | 'parts'>('pages')
  return (
    <>
      <SegmentedControl label="More rows" value={kind} onValueChange={setKind} items={[{ value: 'pages', label: 'Pages' }, { value: 'parts', label: 'Load more' }]} />
      {kind === 'pages' ? <Pages /> : <Parts />}
    </>
  )
}
