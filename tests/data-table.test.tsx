// @vitest-environment happy-dom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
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
const status = () => screen.getByRole('status').textContent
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
    expect([order(), sortOf('Name'), region.scrollTop]).toEqual(['[Tue] a c [Mon] d b f [Wed] e', 'ascending', 0])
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
  it('sorts inside each group, and moves the groups only for the column that orders them', () => {
    const groupBy = (item: Item) => ({ id: item.day, label: `[${item.day}]` })
    const { rerender } = render(draw({ groupBy }))
    expect(order()).toBe('[Tue] a c [Mon] b d f [Wed] e')
    rerender(draw({ groupBy, sort: { id: 'day', direction: 'descending' } }))
    expect(order()).toBe('[Wed] e [Tue] a c [Mon] b d f')
    rerender(draw({ groupBy, sort: { id: 'name', direction: 'ascending' } }))
    expect(order()).toBe('[Tue] a c [Mon] d b f [Wed] e')
  })

  it('keeps what a row holds when a sort changes the first row of its group', async () => {
    const drafts = [...columns, { id: 'note', header: 'Note', cell: (item: Item) => <input aria-label={`Note for ${item.id}`} /> }]
    render(draw({ columns: drafts, groupBy: item => ({ id: item.day, label: `[${item.day}]` }) }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Note for b' }), 'draft')
    await press('Name')
    expect(order()).toBe('[Tue] a c [Mon] d b f [Wed] e')
    expect((screen.getByRole('textbox', { name: 'Note for b' }) as HTMLInputElement).value).toBe('draft')
  })

  it('keeps what a row holds when a server takes away the group before it', async () => {
    const drafts = [...columns, { id: 'note', header: 'Note', cell: (item: Item) => <input aria-label={`Note for ${item.id}`} /> }]
    const server = (data: Item[]) => draw({ manual: true, data, columns: drafts, groupBy: item => ({ id: item.day, label: `[${item.day}]` }) })
    const { rerender } = render(server(items.slice(0, 3)))
    await userEvent.type(screen.getByRole('textbox', { name: 'Note for c' }), 'draft')
    rerender(server(items.slice(1, 3)))
    expect(order()).toBe('[Mon] b [Tue] c')
    expect((screen.getByRole('textbox', { name: 'Note for c' }) as HTMLInputElement).value).toBe('draft')
  })

  it('keeps the order of a server, with a heading for each run of a group', () => {
    render(draw({ manual: true, data: items.slice(0, 3), groupBy: item => ({ id: item.day, label: `[${item.day}]` }) }))
    expect(order()).toBe('[Tue] a [Mon] b [Tue] c')
  })

  it('carries a group over to the next page', async () => {
    render(draw({ groupBy: item => ({ id: item.day, label: `[${item.day}]` }), pageSize: 3 }))
    expect(order()).toBe('[Tue] a c [Mon] b')
    await press('Next')
    expect(order()).toBe('[Mon] d f [Wed] e')
  })
})

describe('filter', () => {
  const filterText = (item: Item) => `${item.name} ${item.day}`

  it('keeps the rows with every word, in any case, and counts them', () => {
    const { rerender } = render(draw({ filterText, filter: ' ' }))
    expect([order(), status()]).toEqual(['a b c d e f', '6'])
    rerender(draw({ filterText, filter: 'mon ROOM' }))
    expect([order(), status()]).toEqual(['b f', '2 of 6'])
  })

  it('tells no matches from no records', () => {
    const { rerender } = render(draw({ filterText, filter: 'attic', empty: 'No items', noMatches: 'No item has that' }))
    expect([order(), status()]).toEqual(['No item has that', '0 of 6'])
    rerender(draw({ filterText, filter: 'attic', data: [], empty: 'No items', noMatches: 'No item has that' }))
    expect(order()).toBe('No items')
    rerender(draw({ filterText, filter: 'attic', pageSize: 2 }))
    expect(status()).toBe('0 of 6')
  })

  it('goes back to the first page', async () => {
    const onPageChange = vi.fn()
    const { rerender } = render(draw({ filterText, filter: '', pageSize: 2, onPageChange }))
    await press('Next')
    rerender(draw({ filterText, filter: 'room', pageSize: 2, onPageChange }))
    expect([order(), status()]).toEqual(['a b', '1 to 2 of 3'])
    expect(onPageChange.mock.calls).toEqual([[2], [1]])
  })
})

describe('pages', () => {
  it('gives the range, keeps the focus at an end, and starts a new sort at the first page', async () => {
    render(draw({ pageSize: 4 }))
    expect([order(), status()]).toEqual(['a b c d', '1 to 4 of 6'])
    await press('Previous')
    expect(status()).toBe('1 to 4 of 6')
    await press('Next')
    await press('Next')
    expect([order(), status()]).toEqual(['e f', '5 to 6 of 6'])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }))
    await press('Name')
    expect([order(), status()]).toEqual(['d e b f', '1 to 4 of 6'])
  })

  it('shows the last page when the rows of a later one are gone', () => {
    const { rerender } = render(draw({ pageSize: 2, page: 3 }))
    expect(order()).toBe('e f')
    rerender(draw({ pageSize: 2, page: 3, data: items.slice(0, 3) }))
    expect([order(), status()]).toEqual(['c', '3 to 3 of 3'])
  })

  it('draws the rows of a server as they are, and only reports what is asked for', async () => {
    const [onSortChange, onPageChange] = [vi.fn(), vi.fn()]
    render(draw({ manual: true, data: items.slice(0, 2).toReversed(), total: 112, pageSize: 2, page: 13, filter: 'nothing has this', filterText: item => item.name, sort: { id: 'name', direction: 'ascending' }, onSortChange, onPageChange }))
    expect([order(), status(), sortOf('Name')]).toEqual(['b a', '25 to 26 of 112', 'ascending'])
    await press('Next')
    expect(onPageChange).toHaveBeenLastCalledWith(14)
    await press('Name')
    expect(onSortChange).toHaveBeenCalledWith({ id: 'name', direction: 'descending' })
    expect(onPageChange).toHaveBeenLastCalledWith(1)
  })
})

it('keeps the way on and back while a page has no rows', async () => {
  const onPageChange = vi.fn()
  const server = (props: Partial<DataTableProps<Item>>) => draw({ manual: true, total: 6, pageSize: 2, onPageChange, ...props })
  const { rerender } = render(server({ data: items.slice(0, 2), page: 1 }))
  await press('Next')
  rerender(server({ data: [], page: 2, loading: true }))
  expect([order(), status()]).toEqual(['Loading…', ''])
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }))
  rerender(server({ data: [], page: 2, empty: 'Nothing on this page' }))
  expect([order(), status()]).toEqual(['Nothing on this page', '0 of 6'])
  await press('Previous')
  expect(onPageChange).toHaveBeenLastCalledWith(1)
  cleanup()
  for (const [total, count] of [[6, '0 of 6'], [undefined, '0']] as const) {
    render(draw({ data: [], total, onLoadMore: () => {} }))
    expect([screen.queryAllByRole('button', { name: 'Load more' }).length, status()]).toEqual([1, count])
    cleanup()
  }
})

it('keeps the focus in the table when a column stops sorting', () => {
  const { rerender } = render(draw())
  screen.getByRole('button', { name: 'Name' }).focus()
  rerender(draw({ columns: columns.map(column => ({ ...column, sortValue: undefined })) }))
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Items' }))
})

it('watches the rows that show after a server moves them to other bands', () => {
  const watched = new Set<Element>()
  vi.stubGlobal('IntersectionObserver', class {
    own: Element[] = []
    observe(row: Element) { this.own.push(row); watched.add(row) }
    disconnect() { for (const row of this.own) watched.delete(row) }
  })
  const props = { onLoadMore: () => {}, loadOnScroll: true }
  const byDay = (days: string) => draw({ ...props, groupBy: item => { const day = days[items.indexOf(item)]!; return { id: day, label: day } } })
  const { rerender } = render(byDay('xxxyyy'))
  for (const next of ['xxxyyy', 'zzzyyy', 'xyxyxy']) {
    rerender(byDay(next))
    expect([watched.size, [...watched].filter(row => row.isConnected).length]).toEqual([6, 6])
  }
  vi.unstubAllGlobals()
})

describe('loading', () => {
  it('waits for the first rows without the empty text, and offers another try when they fail', async () => {
    const onRetry = vi.fn()
    const props = { data: [], empty: 'No items', onRetry }
    const { rerender } = render(draw({ ...props, loading: true }))
    expect([order(), screen.getByRole('table').getAttribute('aria-busy')]).toEqual(['Loading…', 'true'])
    rerender(draw({ ...props, error: 'The items did not load.' }))
    expect(screen.getByRole('alert').textContent).toBe('The items did not load.Try again')
    await press('Try again')
    expect(onRetry).toHaveBeenCalledOnce()
    rerender(draw({ onRetry }))
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Items' }))
  })

  it('loads the next part, keeps the rows after an error, and hands the focus to the count at the end', async () => {
    const onLoadMore = vi.fn()
    const more = (count: number, props: Partial<DataTableProps<Item>> = {}) => draw({ data: items.slice(0, count), total: 6, onLoadMore, ...props })
    const { rerender } = render(more(2))
    expect([order(), status()]).toEqual(['a b', '2 of 6'])
    await press('Load more')
    rerender(more(2, { loading: true }))
    await press('Load more')
    expect(onLoadMore).toHaveBeenCalledOnce()
    rerender(more(2, { error: 'The next items did not load.' }))
    expect([order(), status()]).toEqual(['a b', 'The next items did not load.2 of 6'])
    const again = screen.getByRole('button', { name: 'Try again' })
    expect(document.activeElement).toBe(again)
    await userEvent.click(again)
    expect(onLoadMore).toHaveBeenCalledTimes(2)
    rerender(more(4))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Load more' }))
    rerender(more(6))
    expect([order(), status(), screen.queryByRole('button', { name: 'Load more' })]).toEqual(['a b c d e f', '6 of 6', null])
    expect(document.activeElement).toBe(screen.getByRole('status'))
  })
})

describe('row actions', () => {
  const rowActions = (withActions: string) => ({ items: (item: Item) => withActions.includes(item.id) ? [{ id: 'move', label: 'Move' }] : [], label: (item: Item) => `Actions for ${item.id}`, onSelect: () => {} })

  it('gives a menu only to a row with actions, in a named column', () => {
    render(draw({ rowActions: rowActions('ac') }))
    expect(screen.getAllByRole('columnheader').at(-1)!.textContent).toBe('Actions')
    expect(screen.getAllByRole('button', { name: /^Actions for/ }).map(button => button.getAttribute('aria-label'))).toEqual(['Actions for a', 'Actions for c'])
  })

  it('keeps the focus in the table when an action takes the menu, or the row, away', async () => {
    function Owner() {
      const [left, setLeft] = useState(items)
      const [done, setDone] = useState(false)
      return draw({ data: left, rowActions: { items: item => item.id === 'a' && done ? [] : [{ id: 'act', label: 'Act' }], label: item => `Actions for ${item.id}`, onSelect: (_, item) => item.id === 'a' ? setDone(true) : setLeft(all => all.filter(({ id }) => id !== item.id)) } })
    }
    render(<Owner />)
    for (const id of ['a', 'b']) {
      await press(`Actions for ${id}`)
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Act' }))
      await waitFor(() => expect(screen.queryByRole('button', { name: `Actions for ${id}` })).toBeNull())
      expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Items' }))
    }
  })

  it('has no column when no row has actions', () => {
    render(draw({ rowActions: rowActions('') }))
    expect(screen.getAllByRole('columnheader')).toHaveLength(columns.length)
  })
})

it('shows the empty text only without rows', () => {
  const { rerender } = render(draw({ empty: 'Nothing yet' }))
  expect(screen.queryByText('Nothing yet')).toBeNull()
  rerender(draw({ empty: 'Nothing yet', data: [] }))
  expect(order()).toBe('Nothing yet')
})
