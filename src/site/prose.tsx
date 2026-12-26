import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'
import { Slot } from '../lib/slot.js'

export interface ProseProps extends ComponentProps<'div'> {
  /** Draws the single child, such as `main` or `article`, as the column. */
  asChild?: boolean | undefined
}

/** Sets the type of the native headings, paragraphs, and lists inside it, for a page that people read. */
export function Prose({ className, asChild = false, ...props }: ProseProps) {
  const Comp = asChild ? Slot : 'div'
  return <Comp data-slot="prose" className={cx('fg-site-prose', className)} {...props} />
}

/** An ordered list of numbered steps. Start each `li` with an `h3`. */
export function Steps({ className, ...props }: ComponentProps<'ol'>) {
  return <ol data-slot="steps" className={cx('fg-site-steps', className)} {...props} />
}
