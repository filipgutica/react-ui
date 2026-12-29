'use client'

import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable } from '@tanstack/react-table'
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { FocusHandoff } from '../lib/focus-handoff.js'
import { SortIcon } from '../lib/icons.js'
import { useControllable } from '../lib/use-controllable.js'
import { useHydrated } from '../lib/use-hydrated.js'
import { Button } from './button.js'
import { Select } from './field.js'
import { OverflowMenu } from './overflow-menu.js'
import type { OverflowMenuItem } from './overflow-menu.js'
import { Table } from './table.js'

export interface DataTableSort {
  /** The column's `id`. */
  id: string
  direction: 'ascending' | 'descending'
}

export interface DataTableColumn<T> {
  id: string
  /** The column's name. */
  header: string
  /** Gives the name to screen readers only. Such a column does not sort. */
  headerHidden?: boolean | undefined
  cell: (row: T) => ReactNode
  /** What the column sorts by. Without it the column does not sort. `null`, `undefined`, and an empty text always come last. */
  sortValue?: ((row: T) => string | number | null | undefined) | undefined
  /** The first press sorts from high to low, such as for a date or a count. */
  descendingFirst?: boolean | undefined
  /** A sort by this column also puts the groups in its order. Set it on the column that `groupBy` reads. */
  keepsGroups?: boolean | undefined
  /** Aligns the values, and the name, at the end. */
  numeric?: boolean | undefined
  /** This column names the row. The default is the first column. */
  rowHeader?: boolean | undefined
  /** A CSS width, such as `8rem`. */
  width?: string | undefined
}

export interface DataTableGroup {
  id: string
  label: string
}

export interface DataTableRowActions<T> {
  /** The row's actions. A row with none has no menu, and a table where no row has any has no Actions column. */
  items: (row: T) => readonly OverflowMenuItem[]
  /** Names the row's menu, such as "Actions for Build". */
  label: (row: T) => string
  onSelect: (id: string, row: T) => void
}

export interface DataTableProps<T extends object> extends Omit<ComponentProps<'div'>, 'children'> {
  /** Names the region that scrolls. */
  label: string
  columns: readonly DataTableColumn<T>[]
  data: readonly T[]
  getRowId: (row: T) => string
  /** The sorted column. `null` keeps the order of `data`. */
  sort?: DataTableSort | null | undefined
  defaultSort?: DataTableSort | null | undefined
  /** Runs with the new sort. Each press on one column goes to its first direction, the other one, and `null`. */
  onSortChange?: ((sort: DataTableSort | null) => void) | undefined
  /** Puts rows under group headings. A sort orders the rows inside each group. */
  groupBy?: ((row: T) => DataTableGroup) | undefined
  /** The id of the open row. */
  selectedId?: string | null | undefined
  /** Makes each row one target that opens it. The cell that names the row becomes a button, so it can hold no control. */
  onRowOpen?: ((row: T) => void) | undefined
  /** Puts a menu at the end of each row. */
  rowActions?: DataTableRowActions<T> | undefined
  /** Shows only the rows whose `filterText` has every word of this text. Your page draws the field. */
  filter?: string | undefined
  /** The text of a row that `filter` looks in. */
  filterText?: ((row: T) => string) | undefined
  /** Shows this many rows at a time, with buttons for the other pages. */
  pageSize?: number | undefined
  /** The page that shows, from 1. */
  page?: number | undefined
  defaultPage?: number | undefined
  onPageChange?: ((page: number) => void) | undefined
  /** Loads the next part of a long list. The button for it shows until `data` has `total` rows. */
  onLoadMore?: (() => void) | undefined
  /** Also runs `onLoadMore` when the reader comes near the last row. */
  loadOnScroll?: boolean | undefined
  /** How many rows there are in all, when `data` is only a part of them. */
  total?: number | undefined
  /** `data` is already sorted, filtered, and cut to the page, such as by a server. The table only reports what the reader asks for. */
  manual?: boolean | undefined
  /** More rows, or the first ones, are on their way. */
  loading?: boolean | undefined
  /** What went wrong with the last load. The rows stay. */
  error?: ReactNode
  /** Loads again after an `error`. The default is `onLoadMore`. */
  onRetry?: (() => void) | undefined
  /** What to show in place of the rows when there are none. */
  empty?: ReactNode
  /** What to show in place of the rows when `filter` leaves none. */
  noMatches?: ReactNode
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })

// Accents stay different letters. Case does not count, and "Room 9" comes before "Room 10".
const textIn = (language?: string) => new Intl.Collator(language, { numeric: true, sensitivity: 'accent' })
const readerText = textIn()
/** A server does not know the reader's language, so the page hydrates in this one. */
const serverText = textIn('en')
const counts = new Intl.NumberFormat('en')

/** Numbers come before text. */
const compare = (text: Intl.Collator, a: string | number, b: string | number): number => {
  if (typeof a === 'string' && typeof b === 'string') return text.compare(a, b)
  if (typeof a === 'number' && typeof b === 'number') return Number(a > b) - Number(a < b)
  return typeof a === 'number' ? -1 : 1
}

/** TanStack Table puts only `undefined` last whichever way a column is sorted. */
const present = (value: string | number | null | undefined): string | number | undefined =>
  value === null || value === '' || Number.isNaN(value) ? undefined : value

const wordsOf = (text: string): string[] => text.toLowerCase().split(/\s+/).filter(Boolean)

/** The groups in the order in which the rows first name them. */
const inGroups = <R,>(rows: readonly R[], groupOf: (row: R) => DataTableGroup): (DataTableGroup & { rows: R[] })[] => {
  const groups = new Map<string, DataTableGroup & { rows: R[] }>()
  for (const row of rows) {
    const { id, label } = groupOf(row)
    const group = groups.get(id)
    if (group) group.rows.push(row)
    else groups.set(id, { id, label, rows: [row] })
  }
  return [...groups.values()]
}

/** A band for each run of rows that share a group, in the order of the rows. The key stays with a group whatever its rows are. */
const inRuns = <R,>(rows: readonly R[], groupOf: (row: R) => DataTableGroup): (DataTableGroup & { key: string, rows: R[] })[] => {
  const runs: (DataTableGroup & { key: string, rows: R[] })[] = []
  const seen = new Map<string, number>()
  for (const row of rows) {
    const { id, label } = groupOf(row)
    const last = runs.at(-1)
    if (last?.id === id) {
      last.rows.push(row)
      continue
    }
    const nth = seen.get(id) ?? 0
    seen.set(id, nth + 1)
    runs.push({ id, label, key: `${nth} ${id}`, rows: [row] })
  }
  return runs
}

/** How far from the last row the next part starts to load. */
const ROWS_AHEAD = 10

/**
 * A table of records that sorts, filters, groups, and opens its rows, and shows a long list in pages or in parts. It scrolls the
 * rows in place when its parent has a height, and stacks them in a narrow place.
 */
export function DataTable<T extends object>({
  ref, className, label, columns, data, getRowId, sort: sortProp, defaultSort = null, onSortChange, groupBy, selectedId, onRowOpen, rowActions,
  filter = '', filterText, pageSize, page: pageProp, defaultPage = 1, onPageChange, onLoadMore, loadOnScroll = false, total, manual = false,
  loading = false, error, onRetry = onLoadMore, empty, noMatches = 'No matches', ...props
}: DataTableProps<T>) {
  const [sort, setSort] = useControllable({ value: sortProp, defaultValue: defaultSort, onChange: onSortChange })
  const [page, setPage] = useControllable({ value: pageProp, defaultValue: defaultPage, onChange: onPageChange })
  const table = useRef<HTMLTableElement>(null)
  const count = useRef<HTMLParagraphElement>(null)
  const root = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => root.current as HTMLDivElement, [])
  const sortId = useId()
  const hydrated = useHydrated()
  // The stylesheet decides when the rows stack. The column names are out of view then, so a list of the sorts replaces their buttons.
  const [stacked, setStacked] = useState(false)
  useLayoutEffect(() => {
    const measure = () => setStacked(getComputedStyle(table.current!.tHead!).position === 'absolute')
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])
  // The page holds only a part of the rows, so whatever sends the parts puts them in order.
  const asGiven = manual || onLoadMore !== undefined
  const sorting = columns.filter(({ headerHidden, sortValue }) => sortValue && !headerHidden)
  const sortedBy = sorting.find(({ id }) => id === sort?.id)

  // TanStack Table keeps each row's values until `data` changes, so new columns take a copy of it. Then it reads a new `sortValue`.
  const [sortable, source] = useMemo(() => {
    const words = asGiven || !filterText ? [] : wordsOf(filter)
    return [
      columns.flatMap(({ id, sortValue }) => sortValue
        ? [{
            id,
            accessorFn: (row: T) => present(sortValue(row)),
            sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }) =>
              compare(hydrated ? readerText : serverText, a.getValue(id) as string | number, b.getValue(id) as string | number),
            sortUndefined: 'last' as const,
          }]
        : []),
      words.length ? data.filter((row) => { const text = filterText!(row).toLowerCase(); return words.every(word => text.includes(word)) }) : [...data],
    ]
  }, [columns, data, hydrated, asGiven, filter, filterText])
  const { rows: sortedRows } = useTable({
    features,
    columns: sortable,
    data: source,
    getRowId,
    state: { sorting: sort && sortedBy && !asGiven ? [{ id: sort.id, desc: sort.direction === 'descending' }] : [] },
  }).getRowModel()

  // The groups stand in the order of `data`, unless the sort is by the column that orders them.
  let ordered = sortedRows
  if (groupBy && !asGiven) {
    const groups = inGroups(sortedRows, row => groupBy(row.original))
    if (sortedBy && !sortedBy.keepsGroups) {
      const places = new Map(inGroups(source, groupBy).map(({ id }, index) => [id, index]))
      groups.sort((a, b) => places.get(a.id)! - places.get(b.id)!)
    }
    ordered = groups.flatMap(group => group.rows)
  }

  const all = asGiven ? total ?? data.length : ordered.length
  const size = onLoadMore ? undefined : pageSize
  const pages = size ? Math.max(1, Math.ceil(all / size)) : 1
  const current = Math.min(Math.max(1, page), pages)
  const start = size ? (current - 1) * size : 0
  const rows = size && !asGiven ? ordered.slice(start, start + size) : ordered
  const groups = groupBy ? inRuns(rows, row => groupBy(row.original)) : undefined
  const more = onLoadMore !== undefined && (total === undefined || data.length < total)

  const sortKey = sort && sortedBy ? `${sort.direction} ${sort.id}` : null
  // A new part keeps the reader's place. A new order, filter, or page starts at its first row.
  const view = `${sortKey} ${current} ${filter}`
  const shown = useRef({ view, filter })
  useEffect(() => {
    if (shown.current.view === view) return
    const filtered = shown.current.filter !== filter
    shown.current = { view, filter }
    table.current!.parentElement!.scrollTop = 0
    if (filtered && page !== 1) setPage(1)
  })

  const load = useRef(onLoadMore)
  useEffect(() => { load.current = onLoadMore })
  const waits = loadOnScroll && more && !loading && !error
  // React draws a row again when its id or its band changes. The observer has to follow the new element.
  const tail = (groups ?? [{ key: '', rows }]).flatMap(({ key, rows }) => rows.map(({ id }) => `${key} ${id}`)).slice(-ROWS_AHEAD).join('\n')
  useEffect(() => {
    if (!waits || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return
      observer.disconnect()
      load.current?.()
    })
    // Each of the last rows, because a fast scroll can jump past the first of them.
    for (const row of [...table.current!.querySelectorAll('[data-row]')].slice(-ROWS_AHEAD)) observer.observe(row)
    return () => observer.disconnect()
  }, [waits, rows.length, tail])

  const changeSort = (next: DataTableSort | null): void => {
    setSort(next)
    if (page !== 1) setPage(1)
  }
  const press = ({ id, descendingFirst }: DataTableColumn<T>): void => {
    const [first, second] = descendingFirst ? ['descending', 'ascending'] as const : ['ascending', 'descending'] as const
    if (sort?.id !== id) changeSort({ id, direction: first })
    else changeSort(sort.direction === first ? { id, direction: second } : null)
  }

  const rowHeader = columns.find(column => column.rowHeader) ?? columns[0]
  const actions = new Map(rowActions ? rows.map(({ id, original }) => [id, rowActions.items(original)]) : [])
  const hasActions = [...actions.values()].some(items => items.length > 0)
  const width = columns.length + (hasActions ? 1 : 0)

  // Explicit roles, because a browser can drop a table's own roles when the rows stack.
  const drawRow = ({ id, original }: { id: string, original: T }) => {
    const selected = id === selectedId || undefined
    const items = hydrated ? actions.get(id) ?? [] : []
    return (
      <tr key={id} role="row" data-row="" className={onRowOpen && 'fg-data-table__row'} aria-selected={selected}>
        {columns.map((column) => {
          const numeric = column.numeric ? '' : undefined
          if (column !== rowHeader) return <td key={column.id} role="cell" data-label={column.headerHidden ? undefined : column.header} data-numeric={numeric}>{column.cell(original)}</td>
          return (
            <th key={column.id} role="rowheader" scope="row" data-numeric={numeric}>
              {onRowOpen && hydrated
                ? <button type="button" className="fg-data-table__open" aria-current={selected} onClick={() => onRowOpen(original)}>{column.cell(original)}</button>
                : column.cell(original)}
            </th>
          )
        })}
        {hasActions
          ? (
              <td role="cell" className="fg-data-table__actions">
                {rowActions && items.length > 0 ? <OverflowMenu label={rowActions.label(original)} items={items} onSelect={action => rowActions.onSelect(action, original)} /> : null}
              </td>
            )
          : null}
      </tr>
    )
  }

  const failed = error !== undefined && error !== null && error !== false && error !== ''
  let message: ReactNode
  if (rows.length === 0) {
    if (failed) message = <>{error}{onRetry ? <Button size="sm" variant="secondary" loading={loading} onClick={onRetry}>Try again</Button> : null}</>
    else if (loading) message = 'Loading…'
    else message = filter.trim() && (asGiven || data.length > 0) ? noMatches : empty
  }

  const parts = size !== undefined || onLoadMore !== undefined
  const known = counts.format(all)
  let range = known
  if (size && rows.length > 0) range = `${counts.format(start + 1)} to ${counts.format(start + rows.length)} of ${known}`
  else if (filter.trim() && !asGiven) range = `${known} of ${counts.format(data.length)}`
  else if (size || (onLoadMore && total !== undefined)) range = `${counts.format(data.length)} of ${known}`
  // Without rows the buttons stay while they lead somewhere, such as back from an empty page. A failed first load has its own.
  const leads = size !== undefined ? pages > 1 : more && !failed
  const paged = rows.length > 0 ? parts || failed : leads
  const filtering = filterText !== undefined || filter !== ''
  const turn = (next: number) => { if (next >= 1 && next <= pages && !loading) setPage(next) }

  return (
    <div data-slot="data-table" className={cx('fg-data-table', className)} data-grouped={groups ? '' : undefined} data-footer={paged ? '' : undefined} {...props} ref={root}>
      {/* A control can leave: a sort when the rows stack, a menu after its last action, Load more after the last part. */}
      <FocusHandoff hasFocus={() => root.current!.contains(document.activeElement)} handOff={() => (paged ? count.current! : table.current!.parentElement!).focus({ preventScroll: true })}>
      {stacked && sorting.length > 0
        ? (
            <div className="fg-data-table__sort-by">
              <label htmlFor={sortId}>Sort by</label>
              <Select
                id={sortId}
                size="sm"
                value={sortedBy ? `${sort!.direction} ${sort!.id}` : ''}
                onChange={({ target: { value } }) => {
                  const [direction] = value.split(' ', 1) as [DataTableSort['direction']]
                  changeSort(value ? { id: value.slice(direction.length + 1), direction } : null)
                }}
              >
                <option value="">Default order</option>
                {sorting.flatMap(({ id, header }) => (['ascending', 'descending'] as const).map(direction => <option key={`${direction} ${id}`} value={`${direction} ${id}`}>{`${header}, ${direction}`}</option>))}
              </Select>
            </div>
          )
        : null}
      <Table ref={table} label={label} stack aria-busy={loading || undefined}>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => {
              const { id, header, headerHidden, sortValue, descendingFirst, numeric, width: columnWidth } = column
              const sorted = sortedBy === column ? sort?.direction : undefined
              const sorts = !headerHidden && sortValue && hydrated && !stacked
              return (
                <th key={id} role="columnheader" scope="col" className="fg-data-table__head" data-numeric={numeric ? '' : undefined} aria-sort={sorted} style={columnWidth ? { width: columnWidth } : undefined}>
                  {headerHidden ? <span className="fg-sr-only">{header}</span> : null}
                  {sorts
                    ? (
                        // The arrow shows the sort, or the one that a press gives.
                        <button type="button" className="fg-data-table__sort" data-direction={sorted ?? (descendingFirst ? 'descending' : 'ascending')} onClick={() => press(column)}>
                          {header}
                          <SortIcon />
                        </button>
                      )
                    : null}
                  {!headerHidden && !sorts ? header : null}
                </th>
              )
            })}
            {hasActions ? <th role="columnheader" scope="col" className="fg-data-table__head fg-data-table__actions">Actions</th> : null}
          </tr>
        </thead>
        {groups?.map(group => (
          <tbody key={group.key} role="rowgroup">
            <tr role="row"><th role="rowheader" scope="rowgroup" colSpan={width} className="fg-data-table__group"><span className="fg-data-table__group-label">{group.label}</span></th></tr>
            {group.rows.map(drawRow)}
          </tbody>
        ))}
        {!groups && rows.length > 0 ? <tbody role="rowgroup">{rows.map(drawRow)}</tbody> : null}
        {message ? <tbody role="rowgroup"><tr role="row"><td role="cell" colSpan={width} className="fg-data-table__empty"><div role={failed ? 'alert' : undefined} className="fg-data-table__message">{message}</div></td></tr></tbody> : null}
      </Table>
        {parts || failed || filtering ? <div className={paged ? 'fg-data-table__footer' : 'fg-sr-only'}>
          {/* Always there, so a screen reader hears each change of it. */}
          <p ref={count} role="status" tabIndex={-1} className="fg-data-table__count">
            {rows.length > 0 && failed ? <span className="fg-data-table__error">{error}</span> : null}
            {(paged || filtering) && !(rows.length === 0 && loading) ? <span>{range}</span> : null}
          </p>
          {paged && (failed ? onRetry && rows.length > 0 : more)
            ? <Button size="sm" variant="secondary" loading={loading} onClick={failed ? onRetry : onLoadMore}>{failed ? 'Try again' : 'Load more'}</Button>
            : null}
          {paged && size !== undefined
            ? (
                // Not disabled at an end, because that would drop the focus of the press that got there.
                <div role="group" aria-label={`Pages of ${label}`} className="fg-data-table__pages">
                  <Button size="sm" variant="secondary" aria-disabled={current === 1 || loading || undefined} onClick={() => turn(current - 1)}>Previous</Button>
                  <Button size="sm" variant="secondary" aria-disabled={current === pages || loading || undefined} onClick={() => turn(current + 1)}>Next</Button>
                </div>
              )
            : null}
        </div> : null}
      </FocusHandoff>
    </div>
  )
}
