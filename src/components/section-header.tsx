import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'

export interface SectionHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  title: ReactNode
  /** 1 for the page's title, 2 for a section in it. */
  level?: 1 | 2 | undefined
  /** Goes on the heading, so a section can take its name from it. */
  id?: string | undefined
  /** Controls for the section, such as a filter, at the end of the title's row. */
  actions?: ReactNode | undefined
  /** One muted line of context. */
  meta?: ReactNode | undefined
  /** Goes between the title and `meta`, such as a `StatusLine`. */
  children?: ReactNode | undefined
}

/** The title of a page or a section, with its status, one line of context, and its controls. */
export function SectionHeader({ className, title, level = 2, id, actions, meta, children, ...props }: SectionHeaderProps) {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div data-slot="section-header" className={cx('fg-section-header', className)} {...props}>
      <div className="fg-section-header__row">
        <Heading id={id} className="fg-section-header__title">{title}</Heading>
        {actions ? <div className="fg-section-header__actions">{actions}</div> : null}
      </div>
      {children}
      {meta ? <p className="fg-section-header__meta">{meta}</p> : null}
    </div>
  )
}
