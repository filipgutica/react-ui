// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { StrictMode, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DataTable } from '@filipgutica/react-ui'
import type { DataTableColumn, DataTableProps, DataTableSort } from '@filipgutica/react-ui'

// The reader's language is Swedish, which puts Å after Z.
vi.hoisted(() => {
  const { Collator } = Intl
  Intl.Collator = function (locale: string | undefined, options: Intl.CollatorOptions) { return new Collator(locale ?? 'sv', options) } as unknown as typeof Collator
})

afterEach(cleanup)

interface Item { id: string, name: string, size?: number | null, day: string }
const items: Item[] = [
  { id: 'a', name: 'room 10', size: 5, day: 'Tue' },
  { id: 'b', name: 'Room 9', size: null, day: 'Mon' },
  { id: 'c', name: '', size: 40, day: 'Tue' },
  { id: 'd', name: 'Annex', size: 5, day: 'Mon' },
  { id: 'e', name: 'annex', size: NaN, day: 'Wed' },
  { id: 'f', name: 'Room 9', day: 'Mon' },
]
const days = ['Mon', 'Tue', 'Wed']
const columns: DataTableColumn<Item>[] = [
  { id: 'id', header: 'Id', cell: item => item.id },
  { id: 'name', header: 'Name', cell: item => item.name, sortValue: item => item.name },
  { id: 'size', header: 'Size', cell: item => item.size, sortValue: item => item.size, descendingFirst: true },
  { id: 'day', header: 'Day', cell: item => item.day, sortValue: item => days.indexOf(item.day), keepsGroups: true },
]
const draw = (props: Partial<DataTableProps<Item>> = {}) => <StrictMode><DataTable label="Items" data={items} getRowId={item => item.id} columns={columns} {...props} /></StrictMode>
/** The first cell of each row, so a group heading shows as its label. */
const order = () => screen.getAllByRole('row').slice(1).map(row => row.firstElementChild!.textContent).join(' ')
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const sortOf = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort')

describe('sorting', () => {
  it('ignores case, reads numbers in text, keeps equal rows in order, and puts empty values last both ways', () => {
    const { rerender } = render(draw({ sort: { id: 'name', direction: 'ascending' } }))
    expect(order()).toBe('d e b f a c')
    rerender(draw({ sort: { id: 'name', direction: 'descending' } }))
    expect(order()).toBe('a b f d e c')
    rerender(draw({ sort: { id: 'size', direction: 'ascending' } }))
    expect(order()).toBe('a d c b e f')
    rerender(draw({ sort: { id: 'size', direction: 'descending' } }))
    expect(order()).toBe('c a d b e f')
  })

  it('goes to the first direction, the other one, and back to the order of data', async () => {
    const onSortChange = vi.fn()
    render(draw({ onSortChange }))
    expect(screen.queryByRole('button', { name: 'Id' })).toBeNull()
    await press('Name')
    expect([order(), sortOf('Name')]).toEqual(['d e b f a c', 'ascending'])
    await press('Name')
    expect(sortOf('Name')).toBe('descending')
    await press('Name')
    expect([order(), sortOf('Name')]).toEqual(['a b c d e f', null])
    await press('Size')
    expect([order(), sortOf('Size')]).toEqual(['c a d b e f', 'descending'])
    expect(onSortChange.mock.calls.map(([sort]) => sort)).toEqual([
      { id: 'name', direction: 'ascending' }, { id: 'name', direction: 'descending' }, null, { id: 'size', direction: 'descending' },
    ])
  })

  it('leaves a controlled sort to its owner', async () => {
    const refuse = vi.fn()
    const { unmount } = render(draw({ sort: null, onSortChange: refuse }))
    await press('Name')
    expect(refuse).toHaveBeenCalledWith({ id: 'name', direction: 'ascending' })
    expect([order(), sortOf('Name')]).toEqual(['a b c d e f', null])
    unmount()
    function Owner() {
      const [sort, setSort] = useState<DataTableSort | null>({ id: 'name', direction: 'ascending' })
      return draw({ sort, onSortChange: setSort })
    }
    render(<Owner />)
    await press('Name')
    expect([order(), sortOf('Name')]).toEqual(['a b f d e c', 'descending'])
  })

  it('puts numbers before text, whatever the order of data', () => {
    const values: (string | number)[] = [-2, '-3', -10]
    for (const data of [values, values.toReversed()]) {
      render(<DataTable label="Mixed" data={data.map(value => ({ value }))} getRowId={({ value }) => `${typeof value} ${value}`} defaultSort={{ id: 'x', direction: 'ascending' }} columns={[{ id: 'x', header: 'X', cell: ({ value }) => value, sortValue: ({ value }) => value }]} />)
      expect(order()).toBe('-10 -2 -3')
      cleanup()
    }
  })

  it('ignores a sort by a column that does not sort', () => {
    const hidden = columns.map(column => column.id === 'name' ? { ...column, headerHidden: true } : column)
    const groupBy = (item: Item) => ({ id: item.day, label: `[${item.day}]` })
    const sort: DataTableSort = { id: 'name', direction: 'ascending' }
    const { rerender } = render(draw({ columns: hidden, groupBy }))
    const region = screen.getByRole('region', { name: 'Items' })
    region.scrollTop = 40
    rerender(draw({ columns: hidden, groupBy, sort }))
    expect([order(), sortOf('Name'), region.scrollTop]).toEqual(['[Tue] a c [Mon] b d f [Wed] e', null, 40])
    rerender(draw({ groupBy, sort }))
    expect([order(), sortOf('Name'), region.scrollTop]).toEqual(['d e b f a c', 'ascending', 0])
  })

  it('reads a new sortValue for the same data', () => {
    const by = (sortValue: (item: Item) => string | number) => draw({ sort: { id: 'x', direction: 'ascending' }, columns: [columns[0]!, { id: 'x', header: 'X', cell: () => null, sortValue }] })
    const { rerender } = render(by(item => item.id))
    expect(order()).toBe('a b c d e f')
    rerender(by(item => -item.id.charCodeAt(0)))
    expect(order()).toBe('f e d c b a')
  })
})

it('hydrates with no mismatch in another language, then sorts by it and shows its controls', async () => {
  const people = ['Zoe', 'Åke'].map(name => ({ name }))
  const table = <DataTable label="People" data={people} getRowId={({ name }) => name} onRowOpen={() => {}} defaultSort={{ id: 'name', direction: 'ascending' }} columns={[{ id: 'name', header: 'Name', cell: ({ name }) => name, sortValue: ({ name }) => name }]} />
  const root = document.body.appendChild(document.createElement('div'))
  root.innerHTML = renderToString(table)
  expect(order()).toBe('Åke Zoe')
  expect(screen.queryAllByRole('button')).toEqual([])
  const onRecoverableError = vi.fn()
  const page = await act(async () => hydrateRoot(root, table, { onRecoverableError }))
  expect(onRecoverableError).not.toHaveBeenCalled()
  expect(order()).toBe('Zoe Åke')
  expect(screen.getAllByRole('button')).toHaveLength(3)
  act(() => page.unmount())
  root.remove()
})

describe('groups', () => {
  it('gathers rows in the order the sorted rows name their groups, and drops the headings for a sort that scatters them', () => {
    const groupBy = (item: Item) => ({ id: item.day, label: `[${item.day}]` })
    const { rerender } = render(draw({ groupBy }))
    expect(order()).toBe('[Tue] a c [Mon] b d f [Wed] e')
    rerender(draw({ groupBy, sort: { id: 'day', direction: 'descending' } }))
    expect(order()).toBe('[Wed] e [Tue] a c [Mon] b d f')
    rerender(draw({ groupBy, sort: { id: 'name', direction: 'ascending' } }))
    expect(order()).toBe('d e b f a c')
  })
})

it('shows the empty text only without rows', () => {
  const { rerender } = render(draw({ empty: 'Nothing yet' }))
  expect(screen.queryByText('Nothing yet')).toBeNull()
  rerender(draw({ empty: 'Nothing yet', data: [] }))
  expect(order()).toBe('Nothing yet')
})
