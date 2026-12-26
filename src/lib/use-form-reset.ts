import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** Runs when the form that the input belongs to is reset, which a native control follows by itself. */
export const useFormReset = (input: RefObject<HTMLInputElement | null>, onReset: () => void): void => {
  const latest = useRef(onReset)
  useEffect(() => { latest.current = onReset })
  useEffect(() => {
    // The event stops at a shadow root, so a document would miss it there.
    const root = input.current?.getRootNode()
    const reset = (event: Event): void => {
      if (!event.defaultPrevented && event.target === input.current?.form) latest.current()
    }
    root?.addEventListener('reset', reset)
    return () => root?.removeEventListener('reset', reset)
  }, [input])
}
