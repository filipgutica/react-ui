import { useId } from 'react'
import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One value for each period, oldest first. `null` is a gap that keeps its place. 0 is a value. */
  values: readonly (number | null)[]
  /** The period, such as "Daily, 1 to 7 March". It shows under the trend and names it. */
  label: string
  /** Hides the label from view, for a page that already shows the period. It still names the trend. */
  hideLabel?: boolean | undefined
  /** "line" for a rate or a level. "bar" for a count of zero or more, such as tokens by day. */
  kind?: 'line' | 'bar' | undefined
}

const WIDTH = 100
const HEIGHT = 24

const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const round = (value: number) => Number(value.toFixed(2))

/**
 * The runs of two or more values as a line and as the area under it, and the values with a gap on both sides as points.
 * A line shows a shape and no values, so its scale starts below its lowest value. It never starts below zero for that,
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
  return { line, area, points, zero: !present.length ? HEIGHT : least < 0 ? y(0) : null }
}

/** One stroke for each value, from the base to just under its round cap. A measured zero is a stub, and a gap is empty. */
const plotBars = (values: readonly (number | null)[]) => {
  const most = Math.max(0, ...values.filter(isValue)) || 1
  return values.map((value, index) => isValue(value) ? `M${round(((index + 0.5) / values.length) * WIDTH)} ${HEIGHT}v${round(-(Math.max(0, value) / most) * (HEIGHT - 4))}` : '').join('')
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

/** A small trend, for the `trend` of a `StatTile`. It shows no values, so put a chart or a table that does on the page. */
export function Sparkline({ className, values, label, hideLabel = false, kind = 'line', ...props }: SparklineProps) {
  const gaps = values.filter(value => !isValue(value)).length
  return (
    <span data-slot="sparkline" className={cx('fg-sparkline', className)} {...props} data-kind={kind}>
      <svg role="img" aria-label={gaps ? `${label}, ${gaps} of ${values.length} without data` : label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
        {kind === 'bar' ? <path className="fg-sparkline__bars" data-density={density(values.length)} d={plotBars(values)} /> : <Line values={values} />}
      </svg>
      {hideLabel ? null : <span className="fg-sparkline__label" aria-hidden="true">{label}</span>}
    </span>
  )
}
