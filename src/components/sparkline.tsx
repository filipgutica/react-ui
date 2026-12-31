import { useId } from 'react'
import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'
import { density, HEIGHT, isValue, placeOf, plotBars, plotLine, WIDTH } from '../lib/trend.js'

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One value for each period, oldest first. `null` is a gap that keeps its place. 0 is a value. */
  values: readonly (number | null)[]
  /** Names the drawing, such as "Daily, 1 to 7 March". It does not show. */
  label: string
  /** "line" for a rate or a level. "bar" for a count of zero or more, such as tokens by day. */
  kind?: 'line' | 'bar' | undefined
  /** The place in `values` to mark: a dot on a line, or the one bar that keeps its colour. */
  marked?: number | undefined
}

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

/** The drawing of a small trend, and nothing else. A `StatCard` draws one from its `sparkline`, with the value and date under a pointer. */
export function Sparkline({ className, values, label, kind = 'line', marked, ...props }: SparklineProps) {
  const gaps = values.filter(value => !isValue(value)).length
  const bars = kind === 'bar' ? plotBars(values) : []
  const bar = { className: 'fg-sparkline__bars', 'data-density': density(values.length) }
  const dot = marked === undefined ? null : placeOf({ values, kind, index: marked })
  return (
    <span data-slot="sparkline" className={cx('fg-sparkline', className)} {...props} data-kind={kind}>
      <svg role="img" aria-label={gaps ? `${label}, ${gaps} of ${values.length} without data` : label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
        {kind === 'bar' ? <path {...bar} data-dim={marked === undefined ? undefined : ''} d={bars.join('')} /> : <Line values={values} />}
        {marked !== undefined && bars[marked] ? <path {...bar} d={bars[marked]} /> : null}
      </svg>
      {dot === null || dot.top === null ? null : <span className="fg-sparkline__dot" aria-hidden="true" style={{ left: `${dot.left}%`, top: `${dot.top}%` }} />}
    </span>
  )
}
