import { Card, CardBody, DataTable, OverflowMenu } from '@filipgutica/react-ui'
import type { DataTableColumn } from '@filipgutica/react-ui'
import { useState } from 'react'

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

/** A page whose table scrolls in place. `rows`, `above`, and `card` in the address change what is on it. */
export function DataTablePage() {
  const [open, setOpen] = useState<string | null>('b1')
  const [last, setLast] = useState('')
  const columns: DataTableColumn<Booking>[] = [
    { id: 'guest', header: 'Guest', cell: booking => booking.guest, sortValue: booking => booking.guest },
    { id: 'day', header: 'Day', cell: booking => days[booking.day], sortValue: booking => booking.day, descendingFirst: true, keepsGroups: true },
    { id: 'room', header: 'Room', cell: booking => booking.room, sortValue: booking => booking.room },
    { id: 'seats', header: 'Seats', cell: booking => booking.seats, sortValue: booking => booking.seats, numeric: true },
    { id: 'menu', header: 'Actions', headerHidden: true, width: '3rem', cell: booking => <OverflowMenu label={`More actions for ${booking.id}`} items={[{ id: 'move', label: 'Move' }, { id: 'copy', label: 'Copy' }]} onSelect={id => setLast(`${id} ${booking.id}`)} /> },
  ]
  const table = (
    <DataTable
      label="Bookings"
      data={rows}
      getRowId={booking => booking.id}
      columns={columns}
      groupBy={booking => ({ id: String(booking.day), label: days[booking.day]! })}
      selectedId={open}
      onRowOpen={(booking) => { setOpen(booking.id); setLast(`open ${booking.id}`) }}
      empty="No bookings yet"
    />
  )
  return (
    <div className="table-page">
      <header style={above ? { height: above } : undefined}><h1>Bookings</h1><p>{rows.length} bookings this week</p></header>
      {params.has('card') ? <Card><CardBody>{table}</CardBody></Card> : table}
      <span role="status" className="fg-sr-only">{last}</span>
    </div>
  )
}
