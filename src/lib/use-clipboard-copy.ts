import { useCallback, useEffect, useRef, useState } from 'react'

const HOLD = 1500

/** Copies text and reports the result. `copied` stays true for 1.5s after a success, for the tick. */
export const useClipboardCopy = (noun: string): { copied: boolean, copy: (text: string) => Promise<string> } => {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  /** Resolves to what went wrong, or to an empty string. */
  const copy = useCallback(async (text: string): Promise<string> => {
    let error = ''
    if (!navigator.clipboard?.writeText) error = `Clipboard unavailable. Select the ${noun} to copy it.`
    else {
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        error = `Could not copy. Select the ${noun} to copy it.`
      }
    }
    if (!mounted.current) return error
    clearTimeout(timer.current)
    setCopied(!error)
    if (!error) timer.current = setTimeout(() => setCopied(false), HOLD)
    return error
  }, [noun])

  return { copied, copy }
}
