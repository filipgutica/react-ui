'use client'

import { useId } from 'react'
import { CartesianGrid, Line, LineChart as RechartsLineChart, Tooltip, XAxis, YAxis } from 'recharts'

import {
  ChartData,
  ChartLegend,
  ChartTitle,
  checkSeries,
  EmptyChart,
  endTicks,
  isEmptyChart,
  defaultFormat,
  niceMax,
  TICK,
  seriesClass,
  useChartTooltip,
} from './chart.js'
import type { ChartBaseProps } from './types.js'

export type LineChartProps<K extends string> = ChartBaseProps<K>

/**
 * A trend over a few periods, one line per series. Colours and dashes come from the series' position; the
 * legend shows each series' latest value; "View data" holds every value as a table. No animation.
 */
export function LineChart<K extends string>({
  title,
  headingLevel,
  data,
  series,
  formatValue = defaultFormat,
  unit,
  note,
  categoryLabel = 'Period',
}: LineChartProps<K>) {
  checkSeries(series, 'LineChart')
  const titleId = useId()
  const tooltip = useChartTooltip(formatValue)
  if (isEmptyChart(data, series)) return <EmptyChart slot="line-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const values = data.flatMap((row) => series.map((item): unknown => row[item.key]).filter((value): value is number => typeof value === 'number'))
  const top = niceMax(Math.max(0, ...values))
  const first = data[0]?.label
  const last = data.at(-1)?.label

  return (
    <figure data-slot="line-chart" className="fg-chart" aria-labelledby={titleId}>
      <ChartTitle id={titleId} level={headingLevel}>
        {title}
      </ChartTitle>
      <div className="fg-chart__plot">
        <RechartsLineChart
          responsive
          style={{ width: '100%', height: '100%' }}
          data={[...data]}
          title={title}
          desc={`Line chart, ${series.map((item) => item.label).join(', ')}, ${first ?? ''} to ${last ?? ''}. Use the arrow keys to move between ${categoryLabel.toLowerCase()}s, or open View data.`}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        >
          <CartesianGrid horizontal={false} vertical={false} />
          <XAxis dataKey="label" tick={TICK} ticks={endTicks(data)} interval={0} tickLine={false} tickMargin={8} padding={{ left: 12, right: 12 }} />
          <YAxis domain={[0, top]} tick={TICK} ticks={[0, top]} tickFormatter={formatValue} tickLine={false} axisLine={false} width="auto" />
          <Tooltip isAnimationActive={false} cursor={{ strokeWidth: 1 }} content={tooltip.content} />
          {series.map((item, index) => (
            <Line
              key={item.key}
              className={`fg-chart__line ${seriesClass(item, index)}`}
              dataKey={item.key}
              name={item.label}
              type="linear"
              connectNulls={false}
              isAnimationActive={false}
              dot={{ r: 3, className: `fg-chart__dot ${seriesClass(item, index)}` }}
              activeDot={{ r: 4, className: `fg-chart__dot ${seriesClass(item, index)}` }}
            />
          ))}
        </RechartsLineChart>
      </div>
      {tooltip.region}
      <ChartLegend data={data} series={series} format={formatValue} withValues shape="line" />
      {note ? <p className="fg-chart__note">{note}</p> : null}
      <ChartData title={title} data={data} series={series} format={formatValue} unit={unit} categoryLabel={categoryLabel} withTotal={false} />
    </figure>
  )
}
