import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface TableProps extends ComponentProps<'table'> {
  /** Names the region that scrolls when the table is wider than its place. */
  label: string
}

/** A native table. Its children are the usual `thead`, `tbody`, and rows. */
export function Table({ className, style, label, ...props }: TableProps) {
  return (
    // Focusable, so a keyboard can scroll a wide table.
    <div data-slot="table" className={cx('fg-table fg-scroll-slim', className)} style={style} role="region" tabIndex={0} aria-label={label}>
      <table className="fg-table__table" {...props} />
    </div>
  )
}
