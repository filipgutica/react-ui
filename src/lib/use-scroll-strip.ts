import { useEffect, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** Scrolls the strip, and never the page, until an item is clear of the edges that fade. */
const reveal = (strip: HTMLElement, item: Element | null): void => {
  if (!item) return
  const { left, right } = item.getBoundingClientRect()
  const bounds = strip.getBoundingClientRect()
  const style = getComputedStyle(strip)
  const start = bounds.left + (parseFloat(style.scrollPaddingLeft) || 0)
  const end = bounds.right - (parseFloat(style.scrollPaddingRight) || 0)
  if (left < start) strip.scrollLeft -= start - left
  else if (right > end) strip.scrollLeft += right - end
}

/**
 * For a row of items that scrolls sideways. Keeps the current item in view on load, after `value` changes, and when the
 * strip or its items resize, and an item that takes focus from a key. Names the edges that hide items in `data-clipped` (`left`,
 * `right`, or `both`), which CSS fades.
 */
export const useScrollStrip = ({ strip, current, value, slack = 1 }: {
  strip: RefObject<HTMLElement | null>
  /** Selects the current item inside the strip. */
  current: string
  value: unknown
  /** How many pixels an edge may hide without a fade. */
  slack?: number | undefined
}): void => {
  const size = useRef<string>(null)

  useLayoutEffect(() => {
    if (strip.current) reveal(strip.current, strip.current.querySelector(current))
  }, [strip, current, value])

  // Runs after every render, because the items are the strip's children: new ones need watching too.
  useEffect(() => {
    const element = strip.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const hidden = element.scrollWidth - element.clientWidth
      // A right-to-left strip scrolls from 0 toward negative values.
      const before = getComputedStyle(element).direction === 'rtl' ? element.scrollLeft + hidden : element.scrollLeft
      const clipped = [before > slack && 'left', hidden - before > slack && 'right'].filter(Boolean)
      if (clipped.length === 0) delete element.dataset.clipped
      else element.dataset.clipped = clipped.length === 2 ? 'both' : String(clipped[0])
    }
    let width = 0
    const observer = new ResizeObserver((entries) => {
      width = entries.find(({ target }) => target === element)?.contentRect.width ?? width
      // A strip with no width is hidden, or WebKit is waiting for a stylesheet: a read would force a layout there and make
      // the browser warn of a resize loop.
      if (width === 0) {
        size.current = null
        return
      }
      const next = `${element.clientWidth}/${element.scrollWidth}`
      if (size.current !== next) reveal(element, element.querySelector(current))
      size.current = next
      measure()
    })
    for (const target of [element, ...element.children]) observer.observe(target)
    // The browser leaves an item that is partly in view where it is. Keys only: a strip that moves under a pointer loses the click.
    const follow = ({ target }: FocusEvent) => {
      if (target instanceof HTMLElement && target.matches(':focus-visible')) reveal(element, target)
    }
    element.addEventListener('focusin', follow)
    element.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      element.removeEventListener('focusin', follow)
      element.removeEventListener('scroll', measure)
    }
  })
}
