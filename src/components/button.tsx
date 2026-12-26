'use client'

import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'
import { Slot } from '../lib/slot.js'
import type { ControlSize } from '../lib/types.js'

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'text' | undefined
  size?: ControlSize | undefined
  /** Shows a spinner and ignores presses. The button keeps focus, which `disabled` would drop. */
  loading?: boolean | undefined
  /** Holds one icon and no text. Name it with `aria-label`. It is a circle, or a quiet tile when `ghost`. */
  iconOnly?: boolean | undefined
  /** Draws the single child, such as a link, as the button. Put `onClick` here and not on the child, or `loading` cannot stop it. */
  asChild?: boolean | undefined
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  iconOnly = false,
  asChild = false,
  disabled,
  type,
  onClick,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly ? '' : undefined}
      aria-busy={loading || undefined}
      className={cx('fg-button', className)}
      aria-disabled={loading || undefined}
      disabled={disabled}
      type={type ?? (asChild ? undefined : 'button')}
      {...props}
      onClick={(event) => {
        if (loading) event.preventDefault()
        else onClick?.(event)
      }}
    />
  )
}
