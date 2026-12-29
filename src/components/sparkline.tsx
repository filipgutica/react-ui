import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One value for each period, oldest first. `null` is a gap that keeps its place. 0 is a value. */
  values: readonly (number | null)[]
  /** The period, such as "Daily, 1 to 7 March". It shows under the line and names it. */
  label: string
}

const WIDTH = 100
const HEIGHT = 24

const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)

/** A path for the runs of two or more values, and one for the values with a gap on both sides. The scale includes zero. */
const plot = (values: readonly (number | null)[]) => {
  const present = values.filter(isValue)
  const low = Math.min(0, ...present)
  const span = Math.max(0, ...present) - low || 1
  const y = (value: number) => Number((HEIGHT - ((value - low) / span) * HEIGHT).toFixed(2))
  const x = (index: number) => values.length > 1 ? Number(((index / (values.length - 1)) * WIDTH).toFixed(2)) : WIDTH / 2
  let line = ''
  let points = ''
  values.forEach((value, index) => {
    if (!isValue(value)) return
    const follows = isValue(values[index - 1])
    if (follows || isValue(values[index + 1])) line += `${follows ? 'L' : 'M'}${x(index)} ${y(value)}`
    else points += `M${x(index)} ${y(value)}h0`
  })
  return { line, points, zero: y(0) }
}

/** A small trend, for the `trend` of a `StatTile`. It shows no values, so put a chart or a table that does on the page. */
export function Sparkline({ className, values, label, ...props }: SparklineProps) {
  const { line, points, zero } = plot(values)
  const gaps = values.filter(value => !isValue(value)).length
  return (
    <span data-slot="sparkline" className={cx('fg-sparkline', className)} {...props}>
      <svg role="img" aria-label={gaps ? `${label}, ${gaps} of ${values.length} without data` : label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
        <path className="fg-sparkline__base" d={`M0 ${zero}H${WIDTH}`} />
        {line ? <path className="fg-sparkline__line" d={line} /> : null}
        {points ? <path className="fg-sparkline__point" d={points} /> : null}
      </svg>
      <span className="fg-sparkline__label" aria-hidden="true">{label}</span>
    </span>
  )
}
