import { Card, CardBody, DataTable, SearchField } from '@filipgutica/react-ui'
import type { DataTableColumn } from '@filipgutica/react-ui'
import { useEffect, useState } from 'react'

import './data-table.css'

interface Booking { id: string, guest: string, room: string, day: number, seats: number | null }

const guests = ['Ana Ruiz', 'Ben Okafor', 'chloe Martin', 'Dev Patel', 'Élise Roy', 'Farid Aziz', 'Grace Lin', 'Hugo Brandt']
const days = ['Monday, March 2', 'Tuesday, March 3', 'Wednesday, March 4', 'Thursday, March 5']
const bookings = Array.from({ length: 60 }, (_, index): Booking => ({
  id: `b${index}`,
  guest: guests[(index * 5) % guests.length]!,
  room: `Room ${(index * 7) % 12 + 1}`,
  day: Math.floor(index / 15),
  seats: index % 9 === 4 ? null : (index * 11) % 28 + 2,
}))

const params = new URLSearchParams(location.search)
const rows = bookings.slice(0, Number(params.get('rows') ?? bookings.length))
const above = Number(params.get('above') ?? 0)

const list = params.get('list')

/** Sends the bookings in parts of 15. The second one fails the first time. */
const useParts = () => {
  const [state, setState] = useState({ count: 0, loading: true, failed: false, tries: 0 })
  useEffect(() => {
    if (!state.loading) return
    const timer = setTimeout(() => setState(({ count, tries }) => count === 15 && tries === 0
      ? { count, loading: false, failed: true, tries: 1 }
      : { count: count + 15, loading: false, failed: false, tries }), 150)
    return () => clearTimeout(timer)
  }, [state.loading])
  return { ...state, load: () => setState(now => ({ ...now, loading: true, failed: false })) }
}

/**
 * A page whose table scrolls in place. `rows`, `above`, and `card` in the address change what is on it. `list=pages` adds pages and a
 * filter, `list=parts` loads the rows in parts with a button, and `list=scroll` also loads them as the reader scrolls.
 */
export function DataTablePage() {
  const [open, setOpen] = useState<string | null>('b1')
  const [last, setLast] = useState('')
  const [filter, setFilter] = useState('')
  const [turned, setTurned] = useState(false)
  const parts = useParts()
  const inParts = list === 'parts' || list === 'scroll'
  const columns: DataTableColumn<Booking>[] = [
    { id: 'guest', header: 'Guest', cell: booking => booking.guest, sortValue: booking => booking.guest },
    { id: 'day', header: 'Day', cell: booking => days[booking.day], sortValue: booking => booking.day, descendingFirst: true, keepsGroups: true },
    { id: 'room', header: 'Room', cell: booking => booking.room, sortValue: booking => booking.room },
    { id: 'seats', header: 'Seats', cell: booking => booking.seats, sortValue: booking => booking.seats, numeric: true },
  ]
  const table = (
    <DataTable
      label="Bookings"
      data={inParts ? (turned ? rows.toReversed() : rows).slice(0, parts.count) : rows}
      getRowId={booking => booking.id}
      columns={columns}
      groupBy={booking => ({ id: String(booking.day), label: days[booking.day]! })}
      selectedId={open}
      rowActions={{ label: booking => `More actions for ${booking.id}`, items: booking => booking.id === 'b4' ? [] : [{ id: 'move', label: 'Move' }, { id: 'copy', label: 'Copy' }], onSelect: (id, booking) => setLast(`${id} ${booking.id}`) }}
      {...list === 'pages' ? { pageSize: 25, filter, filterText: (booking: Booking) => `${booking.guest} ${booking.room}` } : {}}
      {...inParts ? { total: rows.length, loading: parts.loading, error: parts.failed && 'The next bookings did not load.', onLoadMore: parts.load, loadOnScroll: list === 'scroll', onSortChange: () => setTurned(!turned) } : {}}
      onRowOpen={(booking) => { setOpen(booking.id); setLast(`open ${booking.id}`) }}
      empty="No bookings yet"
    />
  )
  return (
    <div className="table-page">
      <header style={above ? { height: above } : undefined}><h1>Bookings</h1><p>{rows.length} bookings this week</p>{list === 'pages' ? <SearchField label="Find a booking" size="sm" value={filter} onValueChange={setFilter} /> : null}</header>
      {params.has('card') ? <Card><CardBody>{table}</CardBody></Card> : table}
      <span id="last" role="status" className="fg-sr-only">{last}</span>
    </div>
  )
}
