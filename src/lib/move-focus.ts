import type { KeyboardEvent } from 'react'
import type { BaseUIEvent } from '@base-ui/react/types'

/**
 * Moves focus between a list's enabled items on the arrow keys, Home, and End. Base UI's own keys stop at disabled items, and read
 * the direction from a provider and not from the page.
 */
export const moveFocus = (event: BaseUIEvent<KeyboardEvent<HTMLElement>>, { items: selector, vertical, loop = true }: { items: string, vertical: boolean, loop?: boolean }): void => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const list = event.currentTarget
  const items = [...list.querySelectorAll<HTMLElement>(`${selector}:not([aria-disabled="true"])`)]
  const [back, forward] = vertical
    ? ['ArrowUp', 'ArrowDown']
    : getComputedStyle(list).direction === 'rtl' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight']
  const at = items.indexOf(event.target as HTMLElement)
  const last = items.length - 1
  const next = { [back]: at === -1 ? last : at - 1, [forward]: at + 1, Home: 0, PageUp: 0, End: last, PageDown: last }[event.key]
  if (next === undefined) return
  event.preventDefault()
  event.preventBaseUIHandler()
  items[loop ? (next + items.length) % items.length : next]?.focus()
}
