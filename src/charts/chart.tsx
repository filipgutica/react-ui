'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { TooltipContentProps, TooltipContentType } from 'recharts'

import { InfoTip } from '../components/info-tip.js'
import { Table } from '../components/table.js'
import { TableIcon } from '../lib/icons.js'
import type { ChartRow, ChartSeries } from './types.js'

export const MAX_SERIES = 3

/** Recharts sets a tick's fill as an inline style; currentColor hands the colour to charts.css. */
export const TICK = { fill: 'currentColor' } as const

/** The category axis labels its first, middle, and last rows. Recharts keys ticks by value, so a repeat would break. */
export const axisTicks = (data: readonly { label: string }[]): string[] =>
  data.length ? [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1].map((index) => data[index]?.label ?? ''))] : []

export const defaultFormat = (value: number): string => value.toLocaleString('en-US', { maximumFractionDigits: 2 })

/** Validates the series count once, at the component boundary. None is allowed: a filter can leave none. */
export const checkSeries = (series: readonly unknown[], component: string): void => {
  if (series.length > MAX_SERIES) {
    throw new RangeError(`${component} takes up to ${MAX_SERIES} series; got ${series.length}.`)
  }
}

/** True when there is nothing to plot: no series, such as after a filter, or no rows. */
export const isEmptyChart = (data: readonly unknown[], series: readonly unknown[]): boolean => data.length === 0 || series.length === 0

/** The series' slot: its own, else its 1-based position. */
export const slotOf = (item: { slot?: 1 | 2 | 3 | undefined }, index: number): number => item.slot ?? index + 1

/** The class that colours a series' marks, by slot. */
export const seriesClass = (item: { slot?: 1 | 2 | 3 | undefined; quiet?: boolean | undefined }, index: number): string =>
  item.quiet ? 'fg-chart__series-quiet' : `fg-chart__series-${slotOf(item, index)}`

const MARKS = [
  (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`,
  (x: number, y: number, r: number) => `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}Z`,
  (x: number, y: number, r: number) => `M${x} ${y - r * 1.35}L${x + r * 1.35} ${y}L${x} ${y + r * 1.35}L${x - r * 1.35} ${y}Z`,
]
/** A series' mark: a dot, a square, or a diamond by slot, so colour is not its only cue. */
export const SeriesMark = ({ slot, className, x, y, r }: { slot: number; className: string; x: number; y: number; r: number }) => (
  <path className={`fg-chart__mark ${className}`} d={MARKS[slot - 1]?.(x, y, r)} />
)

const valueOf = <K extends string>(row: ChartRow<K>, key: K): number | null => {
  const value = row[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** The last row with a value for `key`, so a legend shows the latest available value and where it came from. */
export const latestValue = <K extends string>(data: readonly ChartRow<K>[], key: K): { value: number; label: string } | null => {
  for (let index = data.length - 1; index >= 0; index -= 1) {
    const row = data[index]
    if (!row) continue
    const value = valueOf(row, key)
    if (value !== null) return { value, label: row.label }
  }
  return null
}

const STEPS = [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10]
/** A round top for the value axis at or above `max`, whose half is round too. With `whole`, the half of a count is a whole number. */
export const niceMax = (max: number, whole = false): number => {
  if (max <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(max))
  // Rounds off what a power below one leaves behind, such as 0.6000000000000001.
  const tops = [...STEPS, 20].map((step) => Number((step * power).toPrecision(3)))
  return tops.find((top) => top >= max && (!whole || top % 2 === 0)) ?? max
}

/** Zero, the middle, and the top. The middle goes when its label would repeat another's. */
export const valueTicks = (values: readonly number[], format: (value: number) => string): number[] => {
  const top = niceMax(Math.max(0, ...values), values.every(Number.isInteger))
  const middle = format(top / 2)
  return middle === format(0) || middle === format(top) ? [0, top] : [0, top / 2, top]
}

/** The top of a chart: its title and what explains it, the control that swaps the plot for its data, and its one figure. */
export const ChartHead = ({ id, title, level = 2, info, value, context, data }: {
  id: string
  title: string
  level?: 2 | 3 | undefined
  info?: ReactNode
  value?: ReactNode
  context?: ReactNode
  data?: { shown: boolean; toggle: () => void } | undefined
}) => {
  const Heading = level === 3 ? 'h3' : 'h2'
  return (
    <div className="fg-chart__head">
      <div className="fg-chart__title-row">
        <Heading id={id} className="fg-chart__title">{title}</Heading>
        {info ? <InfoTip label={`About ${title}`}>{info}</InfoTip> : null}
      </div>
      {data ? (
        <button type="button" className="fg-chart__toggle fg-quiet-action" aria-label="View data" title="View data" aria-describedby={id} aria-pressed={data.shown} onClick={data.toggle}>
          <TableIcon />
        </button>
      ) : null}
      {value === undefined ? null : <p className="fg-chart__value">{value}</p>}
      {context ? <p className="fg-chart__context">{context}</p> : null}
    </div>
  )
}

/** The figure for a chart with nothing to plot: its title and one muted sentence, so a page around it keeps its layout. */
export const EmptyChart = ({ slot, titleId, title, headingLevel }: { slot: string; titleId: string; title: string; headingLevel?: 2 | 3 | undefined }) => (
  <figure data-slot={slot} data-empty="" className="fg-chart" aria-labelledby={titleId}>
    <ChartHead id={titleId} title={title} level={headingLevel} />
    <p className="fg-chart__empty">No data to show.</p>
  </figure>
)

type LegendProps<K extends string> = {
  data: readonly ChartRow<K>[]
  series: readonly ChartSeries<K>[]
  format: (value: number) => string
  /** Show each series' latest value after its label. */
  withValues: boolean
}

/** One key line: each series' mark, its label, and its latest value. */
export const ChartLegend = <K extends string>({ data, series, format, withValues }: LegendProps<K>) => {
  const last = data.at(-1)?.label
  return (
    <ul className="fg-chart__legend" aria-label="Key">
      {series.map((item, index) => {
        const latest = withValues ? latestValue(data, item.key) : null
        return (
          <li key={item.key}>
            <svg className="fg-chart__swatch" viewBox="0 0 10 10" aria-hidden="true">
              <SeriesMark slot={slotOf(item, index)} className={seriesClass(item, index)} x={5} y={5} r={3.5} />
            </svg>
            <span>{item.label}</span>
            {withValues && latest ? (
              <>
                <b>{format(latest.value)}</b>
                {latest.label !== last ? <span className="fg-chart__meta">{latest.label}</span> : null}
              </>
            ) : null}
            {withValues && !latest ? <span className="fg-chart__meta">no data</span> : null}
          </li>
        )
      })}
    </ul>
  )
}

type ChartDataProps<K extends string> = {
  title: string
  data: readonly ChartRow<K>[]
  series: readonly ChartSeries<K>[]
  format: (value: number) => string
  unit?: string | undefined
  categoryLabel: string
  withTotal: boolean
}

const NoData = () => <span role="img" aria-label="no data">–</span>

/** Every value as a table, in the plot's place. */
export const ChartData = <K extends string>({ title, data, series, format, unit, categoryLabel, withTotal }: ChartDataProps<K>) => {
  const captionId = useId()
  return (
    <Table className="fg-chart__data" label={`${title}, data`} aria-describedby={captionId}>
      <caption id={captionId} className={unit ? undefined : 'fg-sr-only'}>{unit ? `${title} (${unit})` : title}</caption>
      <thead>
        <tr>
          <th scope="col">{categoryLabel}</th>
          {series.map(item => <th key={item.key} scope="col" data-numeric="">{item.label}</th>)}
          {withTotal ? <th scope="col" data-numeric="">Total</th> : null}
        </tr>
      </thead>
      <tbody>
        {data.map(row => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {series.map((item) => {
              const value = valueOf(row, item.key)
              return <td key={item.key} data-numeric="">{value === null ? <NoData /> : format(value)}</td>
            })}
            {withTotal ? <td data-numeric="">{totalText(row, series, format) ?? <NoData />}</td> : null}
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

export const rowTotal = <K extends string>(row: ChartRow<K>, series: readonly ChartSeries<K>[]): number =>
  series.reduce((sum, item) => sum + (valueOf(row, item.key) ?? 0), 0)

/** A row's total as text. It says when a series has no value, and is `null` when none has one, so a gap never reads as a measured zero. */
export const totalText = <K extends string>(row: ChartRow<K>, series: readonly ChartSeries<K>[], format: (value: number) => string): string | null => {
  const missing = series.filter(item => valueOf(row, item.key) === null).length
  if (missing === series.length) return null
  return missing ? `${format(rowTotal(row, series))} partial` : format(rowTotal(row, series))
}

/**
 * Tooltip content drawn as the design system's floating layer. Recharts hides its wrapper while inactive, so the
 * layer is hidden from screen readers and reports its values to `onAnnounce` for a live region outside it.
 */
export const ChartTooltip = ({
  active,
  payload,
  label,
  format,
  onAnnounce,
}: Pick<TooltipContentProps<number, string>, 'active' | 'payload' | 'label'> & {
  format: (value: number) => string
  onAnnounce: (text: string) => void
}) => {
  const shown = active && payload?.length ? payload : null
  const valueText = (value: unknown) => (typeof value === 'number' ? format(value) : 'no data')
  const announcement = shown ? `${String(label)}: ${shown.map((entry) => `${entry.name} ${valueText(entry.value)}`).join(', ')}` : ''
  useEffect(() => onAnnounce(announcement), [announcement, onAnnounce])
  return (
    <div className="fg-chart__tooltip" aria-hidden="true">
      {shown ? (
        <>
          <span className="fg-chart__meta">{label}</span>
          {shown.map((entry) => (
            <span key={String(entry.dataKey)}>
              {entry.name} <b>{valueText(entry.value)}</b>
            </span>
          ))}
        </>
      ) : null}
    </div>
  )
}

/**
 * The tooltip content for a chart and the always-present live region that announces the values it shows. The region
 * empties when Escape dismisses the tooltip, which Recharts does without changing the tooltip's `active` prop.
 */
export const useChartTooltip = (format: (value: number) => string) => {
  const [announcement, setAnnouncement] = useState('')
  // A stable content function keeps Recharts from remounting the tooltip, which would announce a dismissed value again.
  const content = useMemo<TooltipContentType>(() => (props) => <ChartTooltip {...props} format={format} onAnnounce={setAnnouncement} />, [format])
  const region = (
    <p className="fg-sr-only" role="status">
      {announcement}
    </p>
  )
  // Recharts dismisses a tooltip on Escape anywhere in the document, focus in the plot or not.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setAnnouncement('')
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
  return { content, region }
}
