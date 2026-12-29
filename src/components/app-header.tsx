'use client'

import { useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { useScrollStrip } from '../lib/use-scroll-strip.js'
import { SkipLink } from '../site/skip-link.js'

export interface AppHeaderLink {
  label: string
  href: string
  /** Marks the page that is open. */
  current?: boolean | undefined
}

export interface AppHeaderProps extends Omit<ComponentProps<'header'>, 'children'> {
  /** The app's name, which links to `brandHref`. */
  brand: ReactNode
  brandHref?: string | undefined
  /** The app's pages, six at most. */
  links: readonly AppHeaderLink[]
  /** Names the navigation. A screen reader adds "navigation". */
  navLabel?: string | undefined
  /** The id of the page's `main`, which the skip link moves to. */
  mainId?: string | undefined
}

/** The header of a small app: a skip link, the app's name, and its pages. A project site takes `SiteHeader`. */
export function AppHeader({ className, brand, brandHref = '/', links, navLabel = 'Primary', mainId = 'main', ...props }: AppHeaderProps) {
  const strip = useRef<HTMLElement>(null)
  useScrollStrip({ strip, current: '[aria-current]', value: links.find(({ current }) => current)?.href })
  return (
    <header data-slot="app-header" className={cx('fg-app-header', className)} {...props}>
      <SkipLink targetId={mainId} />
      <div className="fg-app-header__inner">
        <a className="fg-app-header__brand" href={brandHref}>{brand}</a>
        <nav ref={strip} className="fg-app-header__links" aria-label={navLabel}>
          {links.map(({ label, href, current }) => <a key={href} href={href} aria-current={current ? 'page' : undefined} data-label={label}>{label}</a>)}
        </nav>
      </div>
    </header>
  )
}
