import { useEffect, useEffectEvent } from 'react'
import type { RefObject } from 'react'

/** Runs when the form that the input belongs to is reset, which a native control follows by itself. */
export const useFormReset = (input: RefObject<HTMLInputElement | null>, onReset: () => void): void => {
  const reset = useEffectEvent((event: Event) => {
    if (!event.defaultPrevented && event.target === input.current?.form) onReset()
  })
  useEffect(() => {
    document.addEventListener('reset', reset)
    return () => document.removeEventListener('reset', reset)
  }, [])
}
