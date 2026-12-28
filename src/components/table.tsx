import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface TableProps extends ComponentProps<'table'> {
  /** Names the region that scrolls when the table is wider than its place. */
  label: string
  /**
   * Stacks each row in a place of 36rem or less, in place of scrolling sideways. Give each `td` its column's name in
   * `data-label`, and each part its table role. A table with a control in its header still scrolls.
   */
  stack?: boolean | undefined
}

/** A native table. Its children are the usual `thead`, `tbody`, and rows. */
export function Table({ className, style, label, stack = false, ...props }: TableProps) {
  return (
    // Focusable, so a keyboard can scroll a wide table.
    <div data-slot="table" className={cx('fg-table fg-scroll-slim', className)} style={style} data-stack={stack ? '' : undefined} role="region" tabIndex={0} aria-label={label}>
      <table className="fg-table__table" role={stack ? 'table' : undefined} {...props} />
    </div>
  )
}
