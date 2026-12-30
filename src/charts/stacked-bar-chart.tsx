'use client'

import { useId, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'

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
  rowTotal,
  seriesClass,
  totalText,
  useChartTooltip,
  valueTicks,
} from './chart.js'
import type { ChartBaseProps, ChartRow } from './types.js'

export interface StackedBarChartProps<K extends string> extends ChartBaseProps<K> {
  /** "vertical": a column per category, such as weeks. "horizontal": a row per category, with its total at the end. */
  orientation?: 'vertical' | 'horizontal' | undefined
}

const ROW_HEIGHT = 30
const STACK = 'stack'

/**
 * Parts of a whole per category, stacked in series order. Colours come from the series' position; the
 * legend names the series; "View data" swaps the plot for a table of every value and the totals. No animation.
 */
export function StackedBarChart<K extends string>({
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
  orientation = 'vertical',
  categoryLabel = orientation === 'vertical' ? 'Period' : 'Item',
}: StackedBarChartProps<K>) {
  checkSeries(series, 'StackedBarChart')
  const titleId = useId()
  const [dataShown, setDataShown] = useState(false)
  const tooltipParts = useChartTooltip(formatValue)
  if (isEmptyChart(data, series)) return <EmptyChart slot="stacked-bar-chart" titleId={titleId} title={title} headingLevel={headingLevel} />
  const ticks = valueTicks(data.map((row) => rowTotal(row, series)), formatValue)
  const horizontal = orientation === 'horizontal'
  const desc = `Stacked bar chart, ${series.map((item) => item.label).join(' and ')}, ${data.length} ${categoryLabel.toLowerCase()}s. ${horizontal ? 'Use the left arrow key to move down the rows and the right arrow key to move up' : 'Use the left and right arrow keys to move between them'}, or turn on View data.`

  const bars = series.map((item, index) => (
    <Bar
      key={item.key}
      {...(horizontal ? { yAxisId: 'label' } : {})}
      className={`fg-chart__bar ${seriesClass(item, index)}`}
      dataKey={item.key}
      name={item.label}
      stackId={STACK}
      isAnimationActive={false}
      maxBarSize={horizontal ? 8 : 20}
      radius={2}
    />
  ))
  // Horizontal bars carry two category axes (labels and totals); the tooltip reads the label axis.
  const tooltip = <Tooltip isAnimationActive={false} filterNull={false} content={tooltipParts.content} {...(horizontal ? { axisId: 'label' } : {})} />

  return (
    <figure data-slot="stacked-bar-chart" data-orientation={orientation} className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} context={context} data={{ shown: dataShown, toggle: () => setDataShown(!dataShown) }} />
      {dataShown ? (
        <ChartData title={title} data={data} series={series} format={formatValue} unit={unit} categoryLabel={categoryLabel} withTotal />
      ) : (
        <div className="fg-chart__plot" data-layout={orientation}>
          {horizontal ? (
            <BarChart
              responsive
              layout="vertical"
              style={{ width: '100%', height: data.length * ROW_HEIGHT + 8 }}
              data={[...data]}
              title={title}
              desc={desc}
              barCategoryGap={8}
              margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
            >
              <XAxis type="number" domain={[0, 'dataMax']} hide />
              <YAxis yAxisId="label" type="category" dataKey="label" axisLine={false} tickLine={false} width="auto" tick={TICK} className="fg-chart__axis-text" />
              {/* A function key reads the total without adding a field to the rows, where it could replace a series named "total". */}
              <YAxis yAxisId="total" type="category" dataKey={(row: ChartRow<K>) => totalText(row, series, formatValue) ?? 'No data'} orientation="right" axisLine={false} tickLine={false} width="auto" tick={TICK} className="fg-chart__axis-text" />
              {tooltip}
              {bars}
            </BarChart>
          ) : (
            <BarChart
              responsive
              style={{ width: '100%', height: '100%' }}
              data={[...data]}
              title={title}
              desc={desc}
              margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tick={TICK} ticks={axisTicks(data)} interval="preserveStartEnd" axisLine={false} tickLine={false} tickMargin={8} />
              <YAxis domain={[0, ticks.at(-1) ?? 1]} tick={TICK} ticks={ticks} interval={0} tickFormatter={formatValue} tickLine={false} axisLine={false} width="auto" />
              {tooltip}
              {bars}
            </BarChart>
          )}
        </div>
      )}
      {tooltipParts.region}
      <ChartLegend data={data} series={series} format={formatValue} withValues={false} />
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
