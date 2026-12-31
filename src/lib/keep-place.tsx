import { Component } from 'react'
import type { ReactNode, RefObject } from 'react'

export interface KeepPlaceProps {
  /** A new value is an update from outside. A change that the reader makes keeps the browser's own behaviour. */
  version: unknown
  /** Holds the places: each element with a `data-place`. Its first line is its name, and the others are names that it had before. */
  root: RefObject<HTMLElement | null>
  /** A part of the root that scrolls by itself. */
  pane?: RefObject<HTMLElement | null> | undefined
  children: ReactNode
}

/** An element, how to find the one that takes its place, and how far it was from the top of what scrolls it. */
interface Held { element: HTMLElement, name: string | undefined, control: number, top: number }
interface Snapshot { focused: Held | undefined, inPane: Held | undefined, onPage: Held | undefined }

interface Frame { top: number, bottom: number }

const topOf = (element: Element): number => element.getBoundingClientRect().top
const namesOf = (place: HTMLElement | null | undefined): string[] => place?.dataset.place?.split('\n') ?? []
const placesIn = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-place]')]
const controlsOf = (place: HTMLElement): HTMLElement[] => [place, ...place.querySelectorAll<HTMLElement>('a[href], button')]

const scrollerOf = (element: HTMLElement): Element => {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) return parent
  }
  return document.scrollingElement ?? document.documentElement
}

const frameOf = (scroller: Element): Frame => scroller === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect()
const isIn = (frame: Frame, element: Element): boolean => {
  const { top, bottom } = element.getBoundingClientRect()
  return bottom > frame.top && top < frame.bottom
}

const hold = (element: HTMLElement | undefined, from = 0): Held | undefined => {
  if (!element) return undefined
  const place = element.closest<HTMLElement>('[data-place]')
  return { element, name: namesOf(place)[0], control: place ? controlsOf(place).indexOf(element) : 0, top: topOf(element) - from }
}

/** The held element, or the one in the same place when an update replaced it. */
const find = (root: HTMLElement, { element, name, control }: Held): HTMLElement | undefined => {
  if (element.isConnected) return element
  const place = name === undefined ? undefined : placesIn(root).find(candidate => namesOf(candidate).includes(name))
  return place && (controlsOf(place)[control] ?? place)
}

/**
 * Holds what the reader is on where it is while an update changes what is above it: the focused control, or the first place in view
 * once the root's top has scrolled away. The focus follows a control that the update replaced. Not every browser holds a place by
 * itself. A class, because only one can measure before a commit. The root and the pane need `overflow-anchor: none`, so that the
 * browser does not move them as well.
 */
export class KeepPlace extends Component<KeepPlaceProps> {
  override getSnapshotBeforeUpdate(previous: KeepPlaceProps): Snapshot | null {
    const root = this.props.root.current
    if (previous.version === this.props.version || !root) return null
    const pane = this.props.pane?.current
    const view = frameOf(scrollerOf(root))
    const list = pane && frameOf(pane)
    const active = document.activeElement
    const focused = active instanceof HTMLElement && root.contains(active) && active.closest('[data-place]') ? active : undefined
    const shown = focused && isIn(view, focused) && !(list && pane.contains(focused) && !isIn(list, focused)) ? focused : undefined
    // Each scrolls on its own, so a row in the pane says nothing about where the page is.
    const inPane = pane && pane.contains(shown ?? null)
    const row = inPane ? shown : list && pane.scrollTop > 0 ? placesIn(pane).find(place => isIn(list, place)) : undefined
    const first = () => topOf(root) < view.top ? placesIn(root).find(place => !pane?.contains(place) && isIn(view, place)) : undefined
    return { focused: hold(focused), inPane: pane && row ? hold(row, topOf(pane)) : undefined, onPage: hold(inPane ? pane : shown ?? first()) }
  }

  override componentDidUpdate(_props: KeepPlaceProps, _state: unknown, held: Snapshot | null): void {
    const root = this.props.root.current
    if (!held || !root) return
    // The pane goes first, because what it holds must not count as a move of the page.
    const pane = this.props.pane?.current
    const row = held.inPane && find(root, held.inPane)
    if (pane && row) pane.scrollBy({ top: topOf(row) - topOf(pane) - held.inPane!.top, behavior: 'instant' })
    const place = held.onPage && find(root, held.onPage)
    if (place) scrollerOf(root).scrollBy({ top: topOf(place) - held.onPage!.top, behavior: 'instant' })
    if (held.focused && !held.focused.element.isConnected) find(root, held.focused)?.focus({ preventScroll: true })
  }

  override render(): ReactNode { return this.props.children }
}
