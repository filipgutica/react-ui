import { createContext, useEffect, useMemo, useState } from 'react'

/** A period that a trend reads out: a place in a list of labels, and the list, so another range never matches it. */
interface ReadPeriod {
  labels: string
  index: number
}

export interface PeriodReader {
  period: ReadPeriod | null
  read: (period: ReadPeriod | null) => void
}

/** Lets the trends of a group read the same period. Null outside a group. */
export const PeriodReaderContext = createContext<PeriodReader | null>(null)

/** Holds the period that is read out, until Escape or a press elsewhere. */
export const usePeriodReader = (): PeriodReader => {
  const [period, setPeriod] = useState<ReadPeriod | null>(null)
  const reading = period !== null
  useEffect(() => {
    if (!reading) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setPeriod(null) }
    // In the capture phase, so a press on another trend ends this one before that trend reads its own.
    const onPointerDown = () => setPeriod(null)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [reading])
  return useMemo(() => ({
    period,
    // The same period again draws nothing, because a pointer moves many times within one.
    read: next => setPeriod(last => last && next && last.index === next.index && last.labels === next.labels ? last : next),
  }), [period])
}
