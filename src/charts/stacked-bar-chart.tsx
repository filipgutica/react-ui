'use client'

import { stack, stackOffsetDiverging } from 'd3-shape'
import { useId } from 'react'

import { defaultFormat } from '../lib/format.js'
import { ChartData, ChartHead, ChartLegend, checkSeries, EmptyChart, isEmptyChart, seriesClass, totalText, useDataView, valueOf } from './chart.js'
import { ChartPlot } from './plot.js'
import type { ChartBaseProps, ChartRow } from './types.js'

export interface StackedBarChartProps<K extends string> extends ChartBaseProps<K> {
  /** "vertical": a column per category, such as weeks. "horizontal": a row per category, with its total at the end. */
  orientation?: 'vertical' | 'horizontal' | undefined
}

const ROW_HEIGHT = 30
/** Room for the table's head and two rows, so the plot and its data can share one height. */
const MIN_ROWS_HEIGHT = 144
const ZERO_MARK = 2

/**
 * Parts of a whole per category, stacked in series order. Colours come from the series' position; the
 * legend names the series; "View data" swaps the plot for a table of every value and the totals. No animation.
 */
export function StackedBarChart<K extends string>({
  title,
  headingLevel,
  value,
  change,
  context,
  info,
  data,
  series,
  formatValue = defaultFormat,
  unit,
  note,
  orientation = 'vertical',
  categoryLabel = orientation === 'vertical' ? 'Period' : 'Item',
}: StackedBarChartProps<K>) {
  checkSeries(series, 'StackedBarChart')
  const titleId = useId()
  const view = useDataView()
  if (isEmptyChart(data, series)) return <EmptyChart slot="stacked-bar-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const horizontal = orientation === 'horizontal'
  const height = horizontal ? Math.max(data.length * ROW_HEIGHT, MIN_ROWS_HEIGHT) : undefined
  const parts = stack<ChartRow<K>, K>().keys(series.map(({ key }) => key)).value((row, key) => valueOf(row, key) ?? 0).offset(stackOffsetDiverging)([...data])
  const ends = parts.flatMap((part) => part.flatMap(([from, to]) => [from, to]))
  // A measured row of nothing but zeros keeps a mark on the baseline, from its first measured part, so it differs from a gap.
  const zeroMarks = data.map((row) => (series.some(({ key }) => valueOf(row, key)) ? undefined : series.find(({ key }) => valueOf(row, key) === 0)?.key))

  return (
    <figure data-slot="stacked-bar-chart" data-orientation={orientation} className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} change={change} context={context} data={view.toggle} />
      {view.shown ? (
        // A server's style attribute would break a strict policy, so its table keeps the usual height.
        <ChartData title={title} data={data} series={series} format={formatValue} unit={unit} categoryLabel={categoryLabel} withTotal height={view.toggle && height} />
      ) : (
        <ChartPlot
          data={data}
          series={series}
          title={title}
          description={`Stacked bar chart, ${series.map((item) => item.label).join(' and ')}, ${data.length} ${categoryLabel.toLowerCase()}s. Use the ${horizontal ? 'up and down' : 'left and right'} arrow keys to move between them, or turn on View data.`}
          format={formatValue}
          values={ends}
          category="band"
          rows={height === undefined ? undefined : { height, end: (row) => totalText(row, series, formatValue) ?? 'No data' }}
        >
          {({ at, value: along, band }) => {
            const thickness = Math.min(band, horizontal ? 8 : 20)
            const bar = (row: number, from: number, to: number) => horizontal
              ? { x: Math.min(from, to), y: at(row) - thickness / 2, width: Math.abs(to - from), height: thickness }
              : { x: at(row) - thickness / 2, y: Math.min(from, to), width: thickness, height: Math.abs(to - from) }
            // Toward the bars, which are all on the other side when every value is negative.
            const zeroEnd = along(0) + ZERO_MARK * (horizontal ? 1 : -1) * (Math.min(...ends) < 0 && Math.max(...ends) === 0 ? -1 : 1)
            return parts.map((part, index) => {
              const item = series[index]
              if (!item) return null
              return (
                <g key={item.key} className={`fg-chart__bar ${seriesClass(item, index)}`}>
                  {part.map(([from, to], row) => {
                    if (from !== to) return <rect key={row} {...bar(row, along(from), along(to))} rx={series.length === 1 ? 4 : 2} />
                    return zeroMarks[row] === item.key ? <rect key={row} className="fg-chart__zero" {...bar(row, along(0), zeroEnd)} /> : null
                  })}
                </g>
              )
            })
          }}
        </ChartPlot>
      )}
      <ChartLegend data={data} series={series} format={formatValue} withValues={false} />
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
