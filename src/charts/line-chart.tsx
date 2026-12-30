'use client'

import { line } from 'd3-shape'
import { useId } from 'react'

import { ChartData, ChartHead, ChartLegend, checkSeries, defaultFormat, EmptyChart, isEmptyChart, seriesClass, SeriesMark, slotOf, useDataView, valueOf } from './chart.js'
import { ChartPlot } from './plot.js'
import type { ChartBaseProps } from './types.js'

export type LineChartProps<K extends string> = ChartBaseProps<K>

/**
 * A trend over a few periods, one thin line per series. A mark shows each line's latest value, and a value between two
 * gaps, which a line cannot draw. The key names two or more series with their latest values. "View data" swaps the plot
 * for a table of every value. No animation.
 */
export function LineChart<K extends string>({
  title,
  headingLevel,
  value,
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
  const view = useDataView()
  if (isEmptyChart(data, series)) return <EmptyChart slot="line-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const lines = series.map((item, index) => ({ ...item, slot: slotOf(item, index), className: seriesClass(item, index), values: data.map((row) => valueOf(row, item.key)) }))

  return (
    <figure data-slot="line-chart" className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} context={context} data={view.toggle} />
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
            [...lines.filter(({ quiet }) => quiet), ...lines.filter(({ quiet }) => !quiet)].map(({ key, slot, className, quiet, values }) => {
              const latest = values.findLastIndex((item) => item !== null)
              const alone = (row: number) => (values[row - 1] ?? null) === null && (values[row + 1] ?? null) === null
              return (
                <g key={key} className={`fg-chart__line ${className}`}>
                  <path className="fg-chart__curve" d={line<number | null>().defined((item) => item !== null).x((_, row) => at(row)).y((item) => y(item ?? 0))(values) ?? undefined} />
                  {values.map((item, row) =>
                    item !== null && (row === active || (row === latest && !quiet) || alone(row))
                      ? <SeriesMark key={row} slot={slot} className={className} x={at(row)} y={y(item)} r={row === active ? 4 : 3} />
                      : null)}
                </g>
              )
            })}
        </ChartPlot>
      )}
      {series.length > 1 ? <ChartLegend data={data} series={series} format={formatValue} withValues /> : null}
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
