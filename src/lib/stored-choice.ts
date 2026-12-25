import { useSyncExternalStore } from 'react'

/**
 * One choice kept in localStorage. Every caller on the page and in other tabs sees a change.
 * When storage is not available, the choice lasts for the visit.
 */
export const createStoredChoice = <T extends string>({ key, values, fallback }: { key: string, values: readonly T[], fallback: T }) => {
  const listeners = new Set<() => void>()
  let visit: T | undefined
  const read = (): T => {
    if (visit) return visit
    try {
      const stored = localStorage.getItem(key)
      return values.find(value => value === stored) ?? fallback
    } catch {
      return fallback
    }
  }
  const subscribe = (notify: () => void) => {
    listeners.add(notify)
    window.addEventListener('storage', notify)
    return () => {
      listeners.delete(notify)
      window.removeEventListener('storage', notify)
    }
  }
  const choose = (value: T): void => {
    try {
      localStorage.setItem(key, value)
      visit = undefined
    } catch {
      visit = value
    }
    for (const notify of listeners) notify()
  }
  const useChoice = (): T => useSyncExternalStore(subscribe, read, () => fallback)
  return { choose, read, useChoice }
}
