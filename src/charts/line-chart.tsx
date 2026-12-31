'use client'

import { area, line } from 'd3-shape'
import { useId } from 'react'

import { defaultFormat } from '../lib/format.js'
import { ChartData, ChartHead, ChartLegend, checkSeries, EmptyChart, isEmptyChart, quietPlace, seriesClass, SeriesMark, slotOf, useDataView, valueOf } from './chart.js'
import { ChartPlot } from './plot.js'
import type { ChartBaseProps } from './types.js'

export type LineChartProps<K extends string> = ChartBaseProps<K>

/**
 * A trend over a few periods, one line per series. A line on its own, or with quiet ones, has a fill that fades to zero.
 * Two or more lines have a mark at their latest value instead, so colour is not what tells them apart. A mark also shows
 * a value between two gaps, which a line cannot draw. The key names two or more series with their latest values. "View data" swaps the plot
 * for a table of every value. No animation.
 */
export function LineChart<K extends string>({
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
  categoryLabel = 'Period',
}: LineChartProps<K>) {
  checkSeries(series, 'LineChart')
  const titleId = useId()
  const fade = useId()
  const view = useDataView()
  if (isEmptyChart(data, series)) return <EmptyChart slot="line-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const lines = series.map((item, index) => ({ ...item, slot: slotOf(item, index), className: seriesClass(item, index), values: data.map((row) => valueOf(row, item.key)) }))

  const loud = lines.filter(({ quiet }) => !quiet)
  const filled = loud.length === 1 && lines.every(({ values }) => values.every((item) => item === null || item >= 0)) ? loud[0]?.key : null

  return (
    <figure data-slot="line-chart" className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} change={change} context={context} data={view.toggle} />
      {view.shown ? (
        <ChartData title={title} data={data} series={series} format={formatValue} unit={unit} categoryLabel={categoryLabel} withTotal={false} />
      ) : (
        <ChartPlot
          data={data}
          series={series}
          title={title}
          description={`Line chart, ${series.map((item) => item.label).join(', ')}, ${data[0]?.label ?? ''} to ${data.at(-1)?.label ?? ''}. Use the left and right arrow keys to move between ${categoryLabel.toLowerCase()}s, or turn on View data.`}
          format={formatValue}
          values={lines.flatMap(({ values }) => values).filter((item) => item !== null)}
          category="point"
        >
          {({ at, value: y, active }) =>
            // Quiet lines come first, so they sit below the ones they are compared with.
            [...lines.filter(({ quiet }) => quiet), ...loud].map(({ key, slot, className, quiet, values }) => {
              const latest = values.findLastIndex((item) => item !== null)
              const alone = (row: number) => (values[row - 1] ?? null) === null && (values[row + 1] ?? null) === null
              const defined = (item: number | null) => item !== null
              return (
                <g key={key} className={`fg-chart__line ${className}`}>
                  {key === filled ? (
                    <>
                      <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1"><stop className="fg-chart__fade" offset="0" /><stop className="fg-chart__fade" offset="1" stopOpacity="0" /></linearGradient>
                      <path className="fg-chart__area" fill={`url(#${fade})`} d={area<number | null>().defined(defined).x((_, row) => at(row)).y0(y(0)).y1((item) => y(item ?? 0))(values) ?? undefined} />
                    </>
                  ) : null}
                  <path className="fg-chart__curve" data-dash={quietPlace(series, key)} d={line<number | null>().defined(defined).x((_, row) => at(row)).y((item) => y(item ?? 0))(values) ?? undefined} />
                  {values.map((item, row) =>
                    item !== null && (row === active || (row === latest && !quiet && loud.length > 1) || alone(row))
                      ? <SeriesMark key={row} slot={slot} className={className} x={at(row)} y={y(item)} r={row === active ? 4 : 3} />
                      : null)}
                </g>
              )
            })}
        </ChartPlot>
      )}
      {series.length > 1 ? <ChartLegend data={data} series={series} format={formatValue} withValues lines /> : null}
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
