'use client'

import { useImperativeHandle, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import type { ControlSize } from '../lib/types.js'
import { useControllable } from '../lib/use-controllable.js'
import { useGlide } from '../lib/use-glide.js'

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
  /** "plain" has no track, for a choice inside a card, such as a chart's view. */
  variant?: 'track' | 'plain' | undefined
  size?: ControlSize | undefined
  disabled?: boolean | undefined
}

export function SegmentedControl<T extends string = string>({
  ref, className, label, items, value, defaultValue, onValueChange, iconOnly = false, variant = 'track', size = 'md', disabled = false, ...props
}: SegmentedControlProps<T>) {
  const [selected, setSelected] = useControllable<T | undefined>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== undefined) onValueChange?.(next) },
  })
  const root = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => root.current as HTMLDivElement, [])
  useGlide({ container: root, value: selected, selected: '[aria-pressed="true"]' })

  return (
    <div data-slot="segmented-control" {...props} ref={root} role="group" aria-label={label} className={cx('fg-segmented', className)} data-size={size} data-icon-only={iconOnly ? '' : undefined} data-variant={variant === 'plain' ? 'plain' : undefined}>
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
