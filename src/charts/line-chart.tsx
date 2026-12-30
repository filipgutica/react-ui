'use client'

import { useId, useState } from 'react'
import { CartesianGrid, Line, LineChart as RechartsLineChart, Tooltip, XAxis, YAxis } from 'recharts'

import {
  axisTicks,
  ChartData,
  ChartHead,
  ChartLegend,
  checkSeries,
  EmptyChart,
  isEmptyChart,
  defaultFormat,
  TICK,
  seriesClass,
  SeriesMark,
  slotOf,
  useChartTooltip,
  valueTicks,
} from './chart.js'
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
  const [dataShown, setDataShown] = useState(false)
  const tooltip = useChartTooltip(formatValue)
  if (isEmptyChart(data, series)) return <EmptyChart slot="line-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const values = data.flatMap((row) => series.map((item): unknown => row[item.key]).filter((value): value is number => typeof value === 'number'))
  const ticks = valueTicks(values, formatValue)
  const first = data[0]?.label
  const last = data.at(-1)?.label

  return (
    <figure data-slot="line-chart" className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} context={context} data={{ shown: dataShown, toggle: () => setDataShown(!dataShown) }} />
      {dataShown ? (
        <ChartData title={title} data={data} series={series} format={formatValue} unit={unit} categoryLabel={categoryLabel} withTotal={false} />
      ) : (
        <div className="fg-chart__plot">
          <RechartsLineChart
            responsive
            style={{ width: '100%', height: '100%' }}
            data={[...data]}
            title={title}
            desc={`Line chart, ${series.map((item) => item.label).join(', ')}, ${first ?? ''} to ${last ?? ''}. Use the left and right arrow keys to move between ${categoryLabel.toLowerCase()}s, or turn on View data.`}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tick={TICK} ticks={axisTicks(data)} interval="preserveStartEnd" axisLine={false} tickLine={false} tickMargin={8} padding={{ left: 12, right: 12 }} />
            <YAxis domain={[0, ticks.at(-1) ?? 1]} tick={TICK} ticks={ticks} interval={0} tickFormatter={formatValue} tickLine={false} axisLine={false} width="auto" />
            <Tooltip isAnimationActive={false} filterNull={false} cursor={{ strokeWidth: 1 }} content={tooltip.content} />
            {series.map((item, index) => {
              const mark = { slot: slotOf(item, index), className: seriesClass(item, index) }
              const has = (row: number) => typeof data[row]?.[item.key] === 'number'
              const latest = data.findLastIndex((_, row) => has(row))
              return (
                <Line
                  key={item.key}
                  className={`fg-chart__line ${mark.className}`}
                  dataKey={item.key}
                  name={item.label}
                  type="linear"
                  connectNulls={false}
                  isAnimationActive={false}
                  // Below the lines it is compared with. Recharts draws lines at 400.
                  {...(item.quiet ? { zIndex: 350 } : {})}
                  dot={({ key, cx = 0, cy = 0, index: row }) =>
                    has(row) && ((row === latest && !item.quiet) || (!has(row - 1) && !has(row + 1))) ? <SeriesMark key={key} {...mark} x={cx} y={cy} r={3} /> : <g key={key} />}
                  activeDot={({ cx = 0, cy = 0 }: { cx?: number; cy?: number }) => <SeriesMark {...mark} x={cx} y={cy} r={4} />}
                />
              )
            })}
          </RechartsLineChart>
        </div>
      )}
      {tooltip.region}
      {series.length > 1 ? <ChartLegend data={data} series={series} format={formatValue} withValues /> : null}
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
