'use client'

import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface SkipLinkProps extends Omit<ComponentProps<'a'>, 'href'> {
  /** The id of the page's `main`. */
  targetId?: string | undefined
}

/** The first link on a page. It shows when it takes focus, and moves focus and the page to the start of `main`, past the header and navigation. */
export function SkipLink({ className, targetId = 'main', children = 'Skip to content', onClick, ...props }: SkipLinkProps) {
  return (
    <a
      data-slot="skip-link"
      className={cx('fg-site-skip', className)}
      {...props}
      href={`#${targetId}`}
      onClick={(event) => {
        onClick?.(event)
        const target = document.getElementById(targetId)
        if (event.defaultPrevented || !target) return
        // Leaves the hash alone, because a hash router would read it as a page.
        event.preventDefault()
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1
        target.focus({ preventScroll: true })
        // Focus alone would leave a page that shows part of the target where it is. auto follows the page's own scroll-behavior.
        target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'auto' })
      }}
    >
      {children}
    </a>
  )
}
