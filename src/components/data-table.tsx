'use client'

import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable } from '@tanstack/react-table'
import { useEffect, useMemo, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { SortIcon } from '../lib/icons.js'
import { useControllable } from '../lib/use-controllable.js'
import { useHydrated } from '../lib/use-hydrated.js'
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
  /** Gives the name to screen readers only, such as for a column of menus. Such a column does not sort. */
  headerHidden?: boolean | undefined
  cell: (row: T) => ReactNode
  /** What the column sorts by. Without it the column does not sort. `null`, `undefined`, and an empty text always come last. */
  sortValue?: ((row: T) => string | number | null | undefined) | undefined
  /** The first press sorts from high to low, such as for a date or a count. */
  descendingFirst?: boolean | undefined
  /** The group headings stay when the table is sorted by this column. Set it on the column that `groupBy` reads. */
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
  /** Puts rows under group headings. Sorting by a column without `keepsGroups` shows one list with no headings. */
  groupBy?: ((row: T) => DataTableGroup) | undefined
  /** The id of the open row. */
  selectedId?: string | null | undefined
  /** Makes each row one target that opens it. The cell that names the row becomes a button, so it can hold no control. */
  onRowOpen?: ((row: T) => void) | undefined
  /** What to show in place of the rows when `data` is empty. */
  empty?: ReactNode
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })

// Accents stay different letters. Case does not count, and "Room 9" comes before "Room 10".
const textIn = (language?: string) => new Intl.Collator(language, { numeric: true, sensitivity: 'accent' })
const readerText = textIn()
/** A server does not know the reader's language, so the page hydrates in this one. */
const serverText = textIn('en')

/** Numbers come before text. */
const compare = (text: Intl.Collator, a: string | number, b: string | number): number => {
  if (typeof a === 'string' && typeof b === 'string') return text.compare(a, b)
  if (typeof a === 'number' && typeof b === 'number') return Number(a > b) - Number(a < b)
  return typeof a === 'number' ? -1 : 1
}

/** TanStack Table puts only `undefined` last whichever way a column is sorted. */
const present = (value: string | number | null | undefined): string | number | undefined =>
  value === null || value === '' || Number.isNaN(value) ? undefined : value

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

/** A table of records that sorts, groups, and opens its rows, and scrolls them in place when its parent has a height. */
export function DataTable<T extends object>({
  className, label, columns, data, getRowId, sort: sortProp, defaultSort = null, onSortChange, groupBy, selectedId, onRowOpen, empty, ...props
}: DataTableProps<T>) {
  const [sort, setSort] = useControllable({ value: sortProp, defaultValue: defaultSort, onChange: onSortChange })
  const table = useRef<HTMLTableElement>(null)
  const hydrated = useHydrated()
  const sortedBy = columns.find(({ id, headerHidden, sortValue }) => sortValue && !headerHidden && id === sort?.id)

  // TanStack Table keeps each row's values until `data` changes, so new columns take a copy of it. Then it reads a new `sortValue`.
  const [sortable, source] = useMemo(() => [
    columns.flatMap(({ id, sortValue }) => sortValue
      ? [{
          id,
          accessorFn: (row: T) => present(sortValue(row)),
          sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }) =>
            compare(hydrated ? readerText : serverText, a.getValue(id) as string | number, b.getValue(id) as string | number),
          sortUndefined: 'last' as const,
        }]
      : []),
    [...data],
  ], [columns, data, hydrated])
  const { rows } = useTable({
    features,
    columns: sortable,
    data: source,
    getRowId,
    state: { sorting: sort && sortedBy ? [{ id: sort.id, desc: sort.direction === 'descending' }] : [] },
  }).getRowModel()

  const sortKey = sort && sortedBy ? `${sort.direction} ${sort.id}` : null
  const shownSort = useRef(sortKey)
  useEffect(() => {
    if (shownSort.current === sortKey) return
    shownSort.current = sortKey
    table.current!.parentElement!.scrollTop = 0
  }, [sortKey])

  const press = ({ id, descendingFirst }: DataTableColumn<T>): void => {
    const [first, second] = descendingFirst ? ['descending', 'ascending'] as const : ['ascending', 'descending'] as const
    if (sort?.id !== id) setSort({ id, direction: first })
    else setSort(sort.direction === first ? { id, direction: second } : null)
  }

  const rowHeader = columns.find(column => column.rowHeader) ?? columns[0]
  const groups = groupBy && (!sortedBy || sortedBy.keepsGroups) ? inGroups(rows, row => groupBy(row.original)) : undefined

  const drawRow = ({ id, original }: { id: string, original: T }) => {
    const selected = id === selectedId || undefined
    return (
      <tr key={id} className={onRowOpen && 'fg-data-table__row'} aria-selected={selected}>
        {columns.map((column) => {
          const numeric = column.numeric ? '' : undefined
          if (column !== rowHeader) return <td key={column.id} data-numeric={numeric}>{column.cell(original)}</td>
          return (
            <th key={column.id} scope="row" data-numeric={numeric}>
              {onRowOpen && hydrated
                ? <button type="button" className="fg-data-table__open" aria-current={selected} onClick={() => onRowOpen(original)}>{column.cell(original)}</button>
                : column.cell(original)}
            </th>
          )
        })}
      </tr>
    )
  }

  return (
    <div data-slot="data-table" className={cx('fg-data-table', className)} data-grouped={groups ? '' : undefined} {...props}>
      <Table ref={table} label={label}>
        <thead>
          <tr>
            {columns.map((column) => {
              const { id, header, headerHidden, sortValue, descendingFirst, numeric, width } = column
              const sorted = sortedBy === column ? sort?.direction : undefined
              return (
                <th key={id} scope="col" className="fg-data-table__head" data-numeric={numeric ? '' : undefined} aria-sort={sorted} style={width ? { width } : undefined}>
                  {headerHidden ? <span className="fg-sr-only">{header}</span> : null}
                  {!headerHidden && sortValue && hydrated
                    ? (
                        // The arrow shows the sort, or the one that a press gives.
                        <button type="button" className="fg-data-table__sort" data-direction={sorted ?? (descendingFirst ? 'descending' : 'ascending')} onClick={() => press(column)}>
                          {header}
                          <SortIcon />
                        </button>
                      )
                    : null}
                  {!headerHidden && !(sortValue && hydrated) ? header : null}
                </th>
              )
            })}
          </tr>
        </thead>
        {groups?.map(group => (
          <tbody key={group.id}>
            <tr><th scope="rowgroup" colSpan={columns.length} className="fg-data-table__group"><span className="fg-data-table__group-label">{group.label}</span></th></tr>
            {group.rows.map(drawRow)}
          </tbody>
        ))}
        {!groups && rows.length > 0 ? <tbody>{rows.map(drawRow)}</tbody> : null}
        {rows.length === 0 && empty ? <tbody><tr><td colSpan={columns.length} className="fg-data-table__empty">{empty}</td></tr></tbody> : null}
      </Table>
    </div>
  )
}
