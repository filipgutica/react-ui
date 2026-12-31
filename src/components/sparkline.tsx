'use client'

import { useContext, useId } from 'react'
import type { ComponentProps, PointerEvent, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { defaultFormat } from '../lib/format.js'
import { PeriodReaderContext, usePeriodReader } from '../lib/read-period.js'

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One value for each period, oldest first. `null` is a gap that keeps its place. 0 is a value. */
  values: readonly (number | null)[]
  /** The period, such as "Daily, 1 to 7 March". It shows under the trend and names it. */
  label: string
  /** Hides the label from view, for a page that already shows the period. It still names the trend. */
  hideLabel?: boolean | undefined
  /** "line" for a rate or a level. "bar" for a count of zero or more, such as tokens by day. */
  kind?: 'line' | 'bar' | undefined
  /** One short date for each value, such as "Mar 6". With them, the value and its date show under a pointer or a finger. */
  labels?: readonly string[] | undefined
  /** Writes the value that shows, such as "$403". */
  formatValue?: ((value: number) => string) | undefined
}

const WIDTH = 100
const HEIGHT = 24

const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const round = (value: number) => Number(value.toFixed(2))

/**
 * The runs of two or more values as a line and as the area under it, and the values with a gap on both sides as points.
 * A line shows a shape and has no axis, so its scale starts below its lowest value. It never starts below zero for that,
 * and a small change stays small.
 */
const plotLine = (values: readonly (number | null)[]) => {
  const present = values.filter(isValue)
  const [least, most] = [Math.min(...present), Math.max(...present)]
  const low = !present.length ? 0 : least <= 0 ? least : Math.max(0, least - Math.max((most - least) / 2, most / 5))
  const span = Math.max(0, most) - low || 1
  const y = (value: number) => round(HEIGHT - ((value - low) / span) * HEIGHT)
  const x = (index: number) => values.length > 1 ? round((index / (values.length - 1)) * WIDTH) : WIDTH / 2
  let [line, area, points] = ['', '', '']
  values.forEach((value, index) => {
    if (!isValue(value)) return
    const [follows, leads] = [isValue(values[index - 1]), isValue(values[index + 1])]
    if (!follows && !leads) {
      points += `M${x(index)} ${y(value)}h0`
      return
    }
    line += `${follows ? 'L' : 'M'}${x(index)} ${y(value)}`
    area += `${follows ? '' : `M${x(index)} ${HEIGHT}`}L${x(index)} ${y(value)}${leads ? '' : `V${HEIGHT}Z`}`
  })
  // Zero shows only when the line crosses it, or when there is no line.
  return { x, y, line, area, points, zero: !present.length ? HEIGHT : least < 0 ? y(0) : null }
}

const barX = (index: number, count: number) => round(((index + 0.5) / count) * WIDTH)
/** One stroke for each value, from the base to just under its round cap. A measured zero is a stub, and a gap is empty. */
const plotBars = (values: readonly (number | null)[]) => {
  const most = Math.max(0, ...values.filter(isValue)) || 1
  return values.map((value, index) => isValue(value) ? `M${barX(index, values.length)} ${HEIGHT}v${round(-(Math.max(0, value) / most) * (HEIGHT - 4))}` : '')
}
/** Narrower bars for more of them. The styles give each a share of the width, so they stay apart in a narrow tile. */
const density = (count: number) => [8, 16, 31, 92, 184].findIndex(most => count <= most) + 1 || 6

const Line = ({ values }: Pick<SparklineProps, 'values'>) => {
  const fade = useId()
  const { line, area, points, zero } = plotLine(values)
  return (
    <>
      <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1"><stop className="fg-sparkline__fade" offset="0" /><stop className="fg-sparkline__fade" offset="1" stopOpacity="0" /></linearGradient>
      {zero === null ? null : <path className="fg-sparkline__base" d={`M0 ${zero}H${WIDTH}`} />}
      {area && zero === null ? <path className="fg-sparkline__area" d={area} fill={`url(#${fade})`} /> : null}
      {line ? <path className="fg-sparkline__line" d={line} /> : null}
      {points ? <path className="fg-sparkline__point" d={points} /> : null}
    </>
  )
}

interface TrendProps extends Required<Pick<SparklineProps, 'values' | 'label' | 'kind'>> {
  /** The period that is read out. */
  read?: number | undefined
}

const Trend = ({ values, label, kind, read }: TrendProps) => {
  const gaps = values.filter(value => !isValue(value)).length
  const bars = kind === 'bar' ? plotBars(values) : []
  const bar = { className: 'fg-sparkline__bars', 'data-density': density(values.length) }
  return (
    <svg role="img" aria-label={gaps ? `${label}, ${gaps} of ${values.length} without data` : label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
      {kind === 'bar' ? <path {...bar} data-dim={read === undefined ? undefined : ''} d={bars.join('')} /> : <Line values={values} />}
      {read !== undefined && bars[read] ? <path {...bar} d={bars[read]} /> : null}
    </svg>
  )
}

/** The trend, and the value and date of the period nearest to the pointer. */
const ReadableTrend = ({ labels, formatValue = defaultFormat, ...trend }: Omit<TrendProps, 'read'> & { labels: readonly string[]; formatValue?: SparklineProps['formatValue'] }) => {
  const { values, kind } = trend
  const own = usePeriodReader()
  const { period, read } = useContext(PeriodReaderContext) ?? own
  const key = JSON.stringify(labels)
  const index = period?.labels === key && period.index < values.length ? period.index : undefined
  const date = index === undefined ? undefined : labels[index]

  const onPointer = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (!box.width || !values.length) return
    const place = (event.clientX - box.left) / box.width
    // A line's periods run from edge to edge, and each bar has its own share of the width.
    const nearest = kind === 'bar' ? Math.floor(place * values.length) : Math.round(place * (values.length - 1))
    read({ labels: key, index: Math.max(0, Math.min(nearest, values.length - 1)) })
  }

  let readout: ReactNode = null
  if (index !== undefined && date !== undefined) {
    const value = values[index]
    const { x, y } = plotLine(values)
    const left = kind === 'bar' ? barX(index, values.length) : x(index)
    const top = kind === 'line' && isValue(value) ? (y(value) / HEIGHT) * 100 : undefined
    readout = (
      <>
        {top === undefined ? null : <span className="fg-sparkline__dot" aria-hidden="true" style={{ left: `${left}%`, top: `${top}%` }} />}
        {/* It moves back by the share of its own width that it moves along, so it stays inside at any width. */}
        <span className="fg-sparkline__readout" aria-hidden="true" data-below={top !== undefined && top < 45 ? '' : undefined} style={{ left: `${left}%`, transform: `translateX(-${left}%)` }}>
          <span className="fg-sparkline__value">{isValue(value) ? formatValue(value) : 'No data'}</span>{' '}
          <span className="fg-sparkline__date">{date}</span>
        </span>
      </>
    )
  }
  return (
    <span
      className="fg-sparkline__plot"
      onPointerDown={onPointer}
      onPointerMove={onPointer}
      // A finger leaves when it lifts, and what it chose stays to be read.
      onPointerLeave={(event) => { if (event.pointerType !== 'touch') read(null) }}
      // The browser took the finger to scroll the page.
      onPointerCancel={() => read(null)}
    >
      <Trend {...trend} read={date === undefined ? undefined : index} />
      {readout}
    </span>
  )
}

/**
 * A small trend, for the `trend` of a `StatTile`. With `labels` a pointer reads each value. A keyboard and a screen reader
 * cannot, so put a chart or a table with the same values on the page.
 */
export function Sparkline({ className, values, label, hideLabel = false, kind = 'line', labels, formatValue, ...props }: SparklineProps) {
  const trend = { values, label, kind }
  return (
    <span data-slot="sparkline" className={cx('fg-sparkline', className)} {...props} data-kind={kind}>
      {labels ? <ReadableTrend {...trend} labels={labels} formatValue={formatValue} /> : <Trend {...trend} />}
      {hideLabel ? null : <span className="fg-sparkline__label" aria-hidden="true">{label}</span>}
    </span>
  )
}
