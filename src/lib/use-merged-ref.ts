import { useCallback } from 'react'
import type { Ref } from 'react'

const attach = <T>(ref: Ref<T> | undefined, node: T): (() => void) => {
  if (typeof ref !== 'function') {
    if (ref) ref.current = node
    return () => { if (ref) ref.current = null }
  }
  const cleanup = ref(node)
  return typeof cleanup === 'function' ? cleanup : () => { ref(null) }
}

/** One ref that sets two, so a component can hold the element that it also hands to its caller. */
export const useMergedRef = <T>(first: Ref<T> | undefined, second: Ref<T> | undefined) => useCallback((node: T) => {
  const detach = [attach(first, node), attach(second, node)]
  return () => { for (const run of detach) run() }
}, [first, second])
