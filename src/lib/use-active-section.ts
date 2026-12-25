'use client'

import { useEffect, useState } from 'react'

export interface ActiveSectionOptions {
  /** The ids of the sections, in page order. An id with no element on the page is skipped. */
  targetIds: readonly string[]
}

interface Jump {
  id: string
  /** The scroll position that brings the section to the inset, within what the page can scroll. */
  landing: number
  /** The closest the page has come to it since the jump. */
  closest: number
}

const ids = (key: string): string[] => key ? key.split(' ') : []

/** The id of the section that the reader is in: the last one above the root's `scroll-padding-top`. */
export const useActiveSection = ({ targetIds }: ActiveSectionOptions): string | undefined => {
  const key = targetIds.join(' ')
  const [active, setActive] = useState(targetIds[0])

  useEffect(() => {
    const targets = ids(key).flatMap((id) => {
      const element = document.getElementById(id)
      return element ? [{ id, element }] : []
    })
    if (targets.length === 0) return
    const root = document.documentElement
    const inset = () => Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
    let frame: number | undefined
    // After a jump the target stays current until the reader scrolls away from where the jump lands,
    // because a short page cannot bring every section to the top.
    let jump: Jump | undefined

    const update = () => {
      frame = undefined
      if (jump) {
        const distance = Math.abs(window.scrollY - jump.landing)
        if (distance > jump.closest + 2) jump = undefined
        else jump.closest = Math.min(jump.closest, distance)
      }
      const top = inset() + 1
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2
      const passed = targets.filter(({ element }) => element.getBoundingClientRect().top <= top)
      setActive(jump?.id ?? (atEnd ? targets.at(-1) : passed.at(-1) ?? targets[0])?.id)
    }
    const schedule = () => { frame ??= requestAnimationFrame(update) }
    const jumpTo = (id: string) => {
      const target = targets.find(candidate => candidate.id === id)
      jump = undefined
      if (target) {
        const offset = window.scrollY + target.element.getBoundingClientRect().top - inset()
        const landing = Math.min(Math.max(offset, 0), Math.max(0, root.scrollHeight - window.innerHeight))
        jump = { id, landing, closest: Math.abs(window.scrollY - landing) }
      }
      schedule()
    }
    const followHash = () => jumpTo(location.hash.slice(1))
    // A second click on the same link changes no hash, so clicks start a jump too.
    const followClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const href = event.target instanceof Element ? event.target.closest('a[href^="#"]')?.getAttribute('href') : undefined
      if (href) jumpTo(href.slice(1))
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', followHash)
    document.addEventListener('click', followClick)
    if (location.hash) followHash()
    schedule()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', followHash)
      document.removeEventListener('click', followClick)
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [key])

  return active
}
