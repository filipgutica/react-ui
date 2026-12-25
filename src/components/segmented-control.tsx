'use client'

import { useImperativeHandle, useLayoutEffect, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import type { ControlSize } from '../lib/types.js'
import { useControllable } from '../lib/use-controllable.js'

export interface SegmentedItem<T extends string = string> {
  value: T
  label: string
  icon?: ReactNode | undefined
  disabled?: boolean | undefined
}

export interface SegmentedControlProps<T extends string = string> extends Omit<ComponentProps<'div'>, 'defaultValue' | 'children'> {
  /** Names the group. */
  label: string
  items: readonly SegmentedItem<T>[]
  value?: T | undefined
  defaultValue?: T | undefined
  onValueChange?: ((value: T) => void) | undefined
  /** Shows only each item's icon. Its label becomes its accessible name and tooltip. */
  iconOnly?: boolean | undefined
  size?: ControlSize | undefined
  disabled?: boolean | undefined
}

export function SegmentedControl<T extends string = string>({
  ref, className, label, items, value, defaultValue, onValueChange, iconOnly = false, size = 'md', disabled = false, ...props
}: SegmentedControlProps<T>) {
  const [selected, setSelected] = useControllable<T | undefined>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== undefined) onValueChange?.(next) },
  })
  const root = useRef<HTMLDivElement>(null)
  const previous = useRef(selected)
  useImperativeHandle(ref, () => root.current as HTMLDivElement, [])

  // Glides the thumb from the option that had it. The leading edge settles first.
  useLayoutEffect(() => {
    const from = root.current?.children[items.findIndex(item => item.value === previous.current)]
    const to = root.current?.children[items.findIndex(item => item.value === selected)]
    previous.current = selected
    if (!from || !to || from === to || !('animate' in to) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = from.getBoundingClientRect()
    const end = to.getBoundingClientRect()
    const right = end.left > start.left
    const glide = (edge: 'left' | 'right', offset: number, duration: number) =>
      to.animate({ [edge]: [`${offset}px`, '0px'] }, { duration, easing: 'ease', pseudoElement: '::before' })
    glide('left', start.left - end.left, right ? 300 : 260)
    glide('right', end.right - start.right, right ? 260 : 300)
  }, [items, selected])

  return (
    <div data-slot="segmented-control" {...props} ref={root} role="group" aria-label={label} className={cx('fg-segmented', className)} data-size={size} data-icon-only={iconOnly ? '' : undefined}>
      {items.map(item => (
        <button
          key={item.value}
          type="button"
          className="fg-segmented__item"
          aria-pressed={item.value === selected}
          aria-label={iconOnly ? item.label : undefined}
          title={iconOnly ? item.label : undefined}
          disabled={disabled || item.disabled}
          onClick={() => { if (item.value !== selected) setSelected(item.value) }}
        >
          {item.icon}
          {iconOnly ? null : item.label}
        </button>
      ))}
    </div>
  )
}
