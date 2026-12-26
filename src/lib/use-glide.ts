import { useEffect, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

// The leading edge settles first, so the fill stretches a little on the way.
const LEAD = 260
const TRAIL = 300

/**
 * Glides a selection fill to the item that a new `value` selects, as the segmented thumb and the selected tab do.
 * Every item draws its own fill on `::before` in CSS, which also covers server rendering and resizes. This only
 * starts the new fill at the old one's edges and lets each edge go home. `data-glide` marks the container meanwhile,
 * so CSS can cross-fade the labels.
 */
export const useGlide = ({ container, value, selected }: {
  container: RefObject<HTMLElement | null>
  value: unknown
  /** Selects the current item inside the container. */
  selected: string
}): void => {
  const settled = useRef(false)
  const last = useRef<HTMLElement>(null)
  const stop = useRef<() => void>(null)

  useEffect(() => {
    // A value that arrives before the first frame, such as a restored choice, shows at once.
    const frame = requestAnimationFrame(() => { settled.current = true })
    return () => {
      cancelAnimationFrame(frame)
      settled.current = false
      stop.current?.()
    }
  }, [])

  useLayoutEffect(() => {
    const root = container.current
    const from = last.current
    const to = root?.querySelector<HTMLElement>(selected) ?? null
    last.current = to
    if (!root || from === to) return
    const reduced = settled.current && from?.isConnected && to && 'animate' in to ? matchMedia('(prefers-reduced-motion: reduce)') : null
    if (!from || !to || !reduced || reduced.matches) return stop.current?.()

    // Before any style is read, or the labels would change with no transition.
    root.toggleAttribute('data-glide', true)
    // An interrupted glide goes on from where its fill is now, so read that before stopping it.
    const fill = getComputedStyle(from, '::before')
    const start = from.getBoundingClientRect()
    const end = to.getBoundingClientRect()
    const left = start.left + parseFloat(fill.left)
    const right = start.right - parseFloat(fill.right)
    // Forced colors can draw no fill, so there is nothing to glide.
    const drawn = fill.content !== 'none'
    stop.current?.()
    root.toggleAttribute('data-glide', drawn)
    if (!drawn) return
    // A new tabindex on the focused tab makes Chrome read styles during React's commit, so its labels already fade at hover's speed.
    for (const fade of root.getAnimations({ subtree: true })) {
      if ('transitionProperty' in fade && fade.transitionProperty === 'color') fade.effect?.updateTiming({ duration: LEAD, easing: 'ease' })
    }

    const rightward = end.left + end.right > left + right
    const glide = (edge: 'left' | 'right', offset: number, duration: number) =>
      to.animate({ [edge]: [`${offset}px`, '0px'] }, { duration, easing: 'ease', pseudoElement: '::before' })
    const edges = [glide('left', left - end.left, rightward ? TRAIL : LEAD), glide('right', end.right - right, rightward ? LEAD : TRAIL)]
    const finish = () => {
      if (stop.current !== finish) return
      for (const edge of edges) edge.cancel()
      root.removeAttribute('data-glide')
      reduced.removeEventListener('change', finish)
      stop.current = null
    }
    stop.current = finish
    // Cancelling rejects, and then the glide has already been cleaned up.
    void Promise.all(edges.map(edge => edge.finished)).then(finish, () => {})
    // The reader can turn motion off while the fill moves.
    reduced.addEventListener('change', finish)
  }, [container, selected, value])
}
