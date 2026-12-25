import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

/** One keyboard key. Use one for each key of a shortcut. */
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return <kbd data-slot="kbd" className={cx('fg-kbd', className)} {...props} />
}
