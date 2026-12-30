'use client'

import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface BarListItem<T extends string = string> {
  value: T
  label: string
  /** Zero or more. `null` is no data, which has no bar. 0 is a value. */
  amount: number | null
}

export interface BarListProps<T extends string = string> extends Omit<ComponentProps<'ul'>, 'children' | 'defaultValue'> {
  /** Names the list. */
  label: string
  items: readonly BarListItem<T>[]
  /** A first row for the whole, such as "All workshops". It has no bar, because the bars compare the items. */
  total?: BarListItem<T> | undefined
  formatValue?: ((amount: number) => string) | undefined
  /** What a row without data says. */
  emptyLabel?: string | undefined
  /** The row that is on. */
  value?: T | undefined
  /** Makes each row a button. */
  onValueChange?: ((value: T) => void) | undefined
}

/** Named amounts on one scale from zero, such as requests by workshop. With `onValueChange`, a row filters what is beside it. */
export function BarList<T extends string = string>({
  className, label, items, total, formatValue = String, emptyLabel = 'No data', value: selected, onValueChange, ...props
}: BarListProps<T>) {
  const top = Math.max(0, ...items.map(({ amount }) => amount ?? 0))
  const row = ({ value, label: name, amount }: BarListItem<T>, bar: boolean) => {
    const parts = (
      <>
        <span className="fg-bar-list__label">{name}</span>
        {' '}
        <span className="fg-bar-list__value">{amount === null ? emptyLabel : formatValue(amount)}</span>
        {bar && amount !== null
          // The width is an attribute, because a strict style policy drops a server's style attributes.
          ? <svg className="fg-bar-list__track" aria-hidden="true" viewBox="0 0 100 1" preserveAspectRatio="none"><rect className="fg-bar-list__bar" width={top > 0 ? (Math.max(0, amount) / top) * 100 : 0} height={1} /></svg>
          : null}
      </>
    )
    return (
      <li key={`${bar}:${value}`}>
        {onValueChange
          ? <button type="button" className="fg-bar-list__row" aria-pressed={value === selected} onClick={() => { if (value !== selected) onValueChange(value) }}>{parts}</button>
          : <div className="fg-bar-list__row">{parts}</div>}
      </li>
    )
  }
  return (
    // Safari drops the role of a list without markers.
    <ul role="list" data-slot="bar-list" aria-label={label} className={cx('fg-bar-list', className)} {...props}>
      {total ? row(total, false) : null}
      {items.map(item => row(item, true))}
    </ul>
  )
}
