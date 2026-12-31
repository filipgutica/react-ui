import { Component } from 'react'
import type { ReactNode, RefObject } from 'react'

export interface KeepPlaceProps {
  /** A new value is an update from outside. A change that the reader makes keeps the browser's own behaviour. */
  version: unknown
  root: RefObject<HTMLElement | null>
  /** Selects what can hold the reader's place inside the root. */
  rows: string
  children: ReactNode
}

const scrollerOf = (element: HTMLElement): Element => {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent
  }
  return document.scrollingElement ?? document.documentElement
}

/**
 * Holds the row that the reader is on where it is while an update changes what is above it: the focused row, or the first one in view
 * once the root's top has scrolled away. Not every browser does this by itself. A class, because only one can measure before a commit.
 * The root needs `overflow-anchor: none`, so that the browser does not move the page as well.
 */
export class KeepPlace extends Component<KeepPlaceProps> {
  override getSnapshotBeforeUpdate(previous: KeepPlaceProps): { row: Element, top: number } | null {
    const root = this.props.root.current
    if (previous.version === this.props.version || !root) return null
    const scroller = scrollerOf(root)
    const edge = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top
    const inView = (row: Element) => {
      const { top, bottom } = row.getBoundingClientRect()
      return bottom > edge && top < window.innerHeight
    }
    const focused = document.activeElement?.closest(this.props.rows)
    const row = focused && root.contains(focused) && inView(focused)
      ? focused
      : root.getBoundingClientRect().top < edge ? [...root.querySelectorAll(this.props.rows)].find(inView) : undefined
    return row ? { row, top: row.getBoundingClientRect().top } : null
  }

  override componentDidUpdate(_props: KeepPlaceProps, _state: unknown, held: { row: Element, top: number } | null): void {
    if (!held?.row.isConnected || !this.props.root.current) return
    const moved = held.row.getBoundingClientRect().top - held.top
    if (moved !== 0) scrollerOf(this.props.root.current).scrollBy({ top: moved, behavior: 'instant' })
  }

  override render(): ReactNode { return this.props.children }
}
