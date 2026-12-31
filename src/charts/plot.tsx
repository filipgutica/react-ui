'use client'

import { scaleBand, scaleLinear, scalePoint } from 'd3-scale'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { valueAxis, valueOf } from './chart.js'
import type { ChartRow, ChartSeries } from './types.js'

/** What a chart's marks are drawn with. The axes and the pointer read the same scales, so they cannot disagree. */
export interface PlotScales {
  /** The centre of a row on the category axis, in pixels. */
  at: (row: number) => number
  /** A value's place on the value axis, in pixels. */
  value: (value: number) => number
  /** The room a row has for its marks. Zero for points. */
  band: number
  /** The row that the pointer or the keyboard is on. */
  active: number | null
}

interface ChartPlotProps<K extends string> {
  data: readonly ChartRow<K>[]
  series: readonly ChartSeries<K>[]
  title: string
  description: string
  format: (value: number) => string
  /** Every value that the value axis has to hold. */
  values: readonly number[]
  /** `point` puts rows on points for lines. `band` gives each row room for bars. */
  category: 'point' | 'band'
  /** Rows that run down the page, with a text at the end of each in place of a value axis. */
  rows?: { height: number; end: (row: ChartRow<K>) => string } | undefined
  children: (scales: PlotScales) => ReactNode
}

/** Room above the top gridline for its label, and between a row and its values. Points run from edge to edge. */
const TOP = 8
const SIDE = 12

/** The first, middle, and last rows, which the category axis labels. */
export const axisRows = (count: number): number[] => (count ? [...new Set([0, Math.floor((count - 1) / 2), count - 1])] : [])

/** The size of the element that `ref` is on, once the browser has one. */
export const useSize = () => {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return { ref, ...size }
}

/** The labels under the plot, each centred on its row and kept inside. The middle one goes when there is no room for it. */
const CategoryAxis = ({ labels, width }: { labels: readonly { row: number; text: string; at: number }[]; width: number }) => {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const spans = [...(ref.current?.children ?? [])] as HTMLElement[]
    const ends = spans.map((span, index) => {
      const start = Math.max(0, Math.min((labels[index]?.at ?? 0) - span.offsetWidth / 2, width - span.offsetWidth))
      span.style.left = `${start}px`
      return { start, end: start + span.offsetWidth }
    })
    const [first, middle, last] = ends
    if (first && middle && last && spans[1]) spans[1].style.visibility = middle.start < first.end + TOP || middle.end > last.start - TOP ? 'hidden' : ''
  })
  return <div ref={ref} className="fg-chart__periods" aria-hidden="true">{labels.map(({ row, text }) => <span key={row}>{text}</span>)}</div>
}

/**
 * The plot that every chart shares: its size, scales, axes, and gridlines, and the values that the pointer or the arrow
 * keys read out. D3 does the maths and React draws, so a chart adds only its marks.
 */
export const ChartPlot = <K extends string>({ data, series, title, description, format, values, category, rows, children }: ChartPlotProps<K>) => {
  const descriptionId = useId()
  const { ref, width, height } = useSize()
  const scaleRef = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<{ row: number; label: string } | null>(null)
  // New values keep the row that is read out. A filter that takes its category away ends it.
  const active = picked && data[picked.row]?.label === picked.label ? picked.row : null
  if (picked && active === null) setPicked(null)
  const pick = (index: number) => setPicked({ row: index, label: data[index]?.label ?? '' })
  const row = active === null ? undefined : data[active]

  const indexes = data.map((_, index) => index)
  const scale = category === 'band'
    ? scaleBand(indexes, [0, rows ? height : width]).paddingInner(0.25).paddingOuter(0.125)
    : scalePoint(indexes, [0, width])
  const at = (index: number) => (scale(index) ?? 0) + scale.bandwidth() / 2
  const axis = valueAxis(values, format)
  const [lowest, highest] = [Math.min(0, ...values), Math.max(0, ...values)]
  const value = rows
    ? scaleLinear([lowest, highest === lowest ? 1 : highest], [0, width])
    : scaleLinear([axis.bottom, axis.top], [height - 1, TOP])

  // Escape hides the values wherever focus is, as a tooltip has to.
  useEffect(() => {
    if (active === null) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setPicked(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [active])

  const onPointer = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const place = rows ? event.clientY - box.top : event.clientX - box.left
    pick(indexes.reduce((nearest, index) => (Math.abs(at(index) - place) < Math.abs(at(nearest) - place) ? index : nearest), 0))
  }
  const [back, forward] = rows ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== back && event.key !== forward) return
    event.preventDefault()
    const next = active === null ? 0 : Math.max(0, Math.min(active + (event.key === forward ? 1 : -1), data.length - 1))
    pick(next)
    // The focus stays on the whole drawing, which can be taller than the window.
    if (rows) scaleRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
  }

  const readings = row ? series.map((item) => {
    const reading = valueOf(row, item.key)
    return { key: item.key, label: item.label, text: reading === null ? 'no data' : format(reading) }
  }) : []
  const place = active === null ? 0 : at(active)
  // The side of the row with more room.
  const beside = place < width / 2 ? { left: place + SIDE, maxWidth: width - place - SIDE } : { right: width - place + SIDE, maxWidth: place - SIDE }

  return (
    <>
      <div className="fg-chart__plot" data-rows={rows ? '' : undefined} style={rows ? { height: rows.height } : undefined}>
        <div ref={scaleRef} className="fg-chart__scale" aria-hidden="true">
          {rows
            ? data.map((item, index) => <span key={index} title={item.label}>{item.label}</span>)
            : axis.ticks.map((tick) => <span key={tick.value} style={{ top: value(tick.value) }}>{tick.label}</span>)}
        </div>
        <div ref={ref} className="fg-chart__canvas">
          <p id={descriptionId} hidden>{description}</p>
          <svg
            className="fg-chart__surface"
            width={width}
            height={height}
            role="application"
            aria-label={title}
            aria-describedby={descriptionId}
            tabIndex={0}
            onFocus={() => pick(active ?? 0)}
            onBlur={() => setPicked(null)}
            onKeyDown={onKeyDown}
            onPointerDown={onPointer}
            onPointerMove={onPointer}
            // A finger leaves when it lifts, and what it chose stays to be read.
            onPointerLeave={(event) => { if (event.pointerType !== 'touch') setPicked(null) }}
          >
            {width > 0 && height > 0 ? (
              <>
                {rows ? null : axis.ticks.map((tick) => <line key={tick.value} className="fg-chart__grid" x1={0} x2={width} y1={Math.round(value(tick.value)) + 0.5} y2={Math.round(value(tick.value)) + 0.5} />)}
                {active === null ? null
                  : category === 'point' ? <line className="fg-chart__cursor" x1={place} x2={place} y1={TOP} y2={height} />
                    : rows ? <rect className="fg-chart__cursor" y={place - scale.step() / 2} width={width} height={scale.step()} />
                      : <rect className="fg-chart__cursor" x={place - scale.step() / 2} y={TOP} width={scale.step()} height={height - TOP} />}
                {children({ at, value, band: scale.bandwidth(), active })}
              </>
            ) : null}
          </svg>
          {row ? (
            <div className="fg-chart__tooltip" aria-hidden="true" style={rows ? { right: 0, top: place + SIDE, maxWidth: width } : { top: 0, ...beside }}>
              <span className="fg-chart__meta">{row.label}</span>
              {readings.map(({ key, label, text }) => <span key={key}>{label} <b>{text}</b></span>)}
            </div>
          ) : null}
        </div>
        {rows ? <div className="fg-chart__ends" aria-hidden="true">{data.map((item, index) => <span key={index}>{rows.end(item)}</span>)}</div>
          : <CategoryAxis width={width} labels={axisRows(data.length).map((index) => ({ row: index, text: data[index]?.label ?? '', at: at(index) }))} />}
      </div>
      <p className="fg-sr-only" role="status">{row ? `${row.label}: ${readings.map(({ label, text }) => `${label} ${text}`).join(', ')}` : ''}</p>
    </>
  )
}
