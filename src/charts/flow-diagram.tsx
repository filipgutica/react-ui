'use client'

import { area, curveBumpX, line } from 'd3-shape'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { Table } from '../components/table.js'
import { defaultFormat } from '../lib/format.js'
import { ChartHead, EmptyChart, NoData, seriesClass, useDataView } from './chart.js'
import { BAR_WIDTH, flowLayout, flowModel } from './flow-layout.js'
import type { FlowModel, FlowModelNode, FlowRibbon, FlowSide } from './flow-layout.js'
import { useSize } from './plot.js'
import type { ChartBaseProps, FlowColumn, FlowLink } from './types.js'

export interface FlowDiagramProps extends Omit<ChartBaseProps<string>, 'data' | 'series' | 'categoryLabel'> {
  /** The stages, in the order of the flow. Every node's `id` is unique in the whole diagram. */
  columns: readonly FlowColumn[]
  /** Each from a node to one in the next column, once for each pair. `null` is no data. 0 is a value. */
  links: readonly FlowLink[]
}

/** With less width for each column, a node's value goes under its name, and "partial" under the value. */
const NARROW = 160
const LINE = 18
/** The names of the columns, over the drawing. */
const COLUMNS = 24
/** Between the drawing and the values that a pointer reads. */
const OFFSET = 8
/** With less room than this over and under a node, they go on top of it. */
const LEAST_ROOM = 56
/** What a finger can hit around a small mark, and what a thin ribbon keeps of that over a wide one. */
const HIT = 24
const THIN_HIT = 6
/** A ribbon below this height is a line, at least this wide. */
const THIN = 3
const LEAST_LINE = 1.25
/** The part of a node's label that takes the pointer, so a wide empty one leaves the ribbons behind it. */
const LABEL_HIT = 96

/** What the pointer or the keyboard is on. It goes by id, so new values keep it. */
type Item = { node: string } | { link: readonly [source: string, target: string] }
const keyOf = (item: Item) => JSON.stringify(item)
const nodeKey = (node: string) => keyOf({ node })
const linkKey = ({ source, target }: { source: string; target: string }) => keyOf({ link: [source, target] })

const totalText = (total: FlowSide, format: (value: number) => string) => (total && total.sum !== null ? `${format(total.sum)}${total.partial ? ' partial' : ''}` : null)
const shareText = (value: number, total: number) => {
  const share = (value / total) * 100
  return share < 1 ? '<1%' : share > 99 && share < 100 ? '>99%' : `${Math.round(share)}%`
}
/** Lines up a label with its bar: the first column at its start, the last at its end, and one between them on its middle. */
const alignOf = (column: number, count: number) => (column === 0 ? 'start' : column === count - 1 ? 'end' : 'center')

/** Every link and total as a table. It is the whole diagram without JavaScript. */
const FlowData = ({ model: { columns, nodes, links }, title, unit, format, height }: { model: FlowModel; title: string; unit?: string | undefined; format: (value: number) => string; height?: number | undefined }) => {
  const captionId = useId()
  const names = new Map(nodes.map(({ id, label }) => [id, label]))
  const row = (from: string, to: string, text: string | null, key: string) => (
    <tr key={key}><th scope="row">{from}</th><td>{to}</td><td data-numeric="">{text ?? <NoData />}</td></tr>
  )
  return (
    <Table className="fg-chart__data" style={height ? { height } : undefined} label={`${title}, data`} aria-describedby={captionId}>
      <caption id={captionId} className={unit ? undefined : 'fg-sr-only'}>{unit ? `${title} (${unit})` : title}</caption>
      <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col" data-numeric="">Value</th></tr></thead>
      <tbody>{links.map(link => row(names.get(link.source) ?? '', names.get(link.target) ?? '', link.value === null ? null : format(link.value), linkKey(link)))}</tbody>
      <tbody>
        {nodes.flatMap(node => [
          node.column > 0 ? row('All', node.label, totalText(node.in, format), `in ${node.id}`) : null,
          node.column < columns.length - 1 ? row(node.label, 'All', totalText(node.out, format), `out ${node.id}`) : null,
        ])}
      </tbody>
    </Table>
  )
}

interface Reading { over: string; lines: readonly { name: string; text: string }[]; under?: string | undefined; says: string }

/** A node's column, name, and total, and both of its sides when they are not the same. */
const readNode = (node: FlowModelNode, columns: readonly FlowColumn[], format: (value: number) => string): Reading => {
  const over = columns[node.column]?.label ?? ''
  const total = totalText(node.total, format)
  // A side without links has nothing to say. One whose links have no value says so.
  const [into, out] = [node.in, node.out].map(side => side && (totalText(side, format) ?? 'no data'))
  const sides = into && out && into !== out ? [{ name: 'In', text: into }, { name: 'Out', text: out }] : []
  return { over, lines: [{ name: node.label, text: total ?? 'No data' }, ...sides], says: [`${over} ${node.label}: ${total ?? 'no data'}`, ...sides.map(({ name, text }) => `${name.toLowerCase()} ${text}`)].join(', ') }
}

/** A link's ends, its value, and its share of what leaves its source, when all of that is known. */
const readRibbon = ({ value }: FlowRibbon, { source, target, out }: { source: string; target: string; out: FlowSide }, format: (value: number) => string): Reading => {
  const over = `${source} to ${target}`
  const under = out && out.sum !== null && !out.partial ? `${shareText(value, out.sum)} of ${source}` : undefined
  return { over, lines: [{ name: '', text: format(value) }], under, says: [`${over}: ${format(value)}`, ...under ? [under] : []].join(', ') }
}

/**
 * The drawing, and the values that a pointer or the arrow keys read out. It has no axes, so it does not use `ChartPlot`,
 * but it takes focus once and reads aloud in the same way.
 */
const FlowPlot = ({ model, title, format, width, narrow, layout }: { model: FlowModel; title: string; format: (value: number) => string; width: number; narrow: boolean; layout: ReturnType<typeof flowLayout> }) => {
  const id = useId()
  const [picked, setPicked] = useState<string | null>(null)
  const tooltip = useRef<HTMLDivElement>(null)
  /** A press gives focus too, and it picks its own item. */
  const pressed = useRef(false)
  const byKey = useRef(false)
  const { columns, nodes } = model
  const { nodes: boxes, ribbons, head, height } = layout
  const byId = new Map(boxes.map(box => [box.id, box]))
  const labelOf = (node: string) => byId.get(node)?.label ?? ''

  // The columns and the ribbons between them, from the start of the flow to its end. Left and right move along it.
  const lanes = columns.flatMap((_, column): Item[][] => [
    nodes.filter(node => node.column === column).map(node => ({ node: node.id })),
    ribbons.filter(({ source }) => byId.get(source)?.column === column).map(({ source, target }) => ({ link: [source, target] })),
  ])
  const lane = picked === null ? -1 : lanes.findIndex(items => items.some(item => keyOf(item) === picked))
  const place = lanes[lane]?.findIndex(item => keyOf(item) === picked) ?? -1
  const active = lanes[lane]?.[place]
  if (picked !== null && !active) setPicked(null)
  const first = lanes.find(items => items.length)?.[0]
  const pick = (item: Item | undefined) => setPicked(item ? keyOf(item) : null)

  // Escape hides the values wherever focus is, as a tooltip has to.
  const reading = active !== undefined
  useEffect(() => {
    if (!reading) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setPicked(null) }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [reading])
  // The focus stays on the whole drawing, which can be taller than the window.
  useLayoutEffect(() => {
    if (byKey.current) tooltip.current?.scrollIntoView({ block: 'nearest' })
    byKey.current = false
  }, [picked])

  const along = (step: 1 | -1): Item | undefined => {
    if (!active) return first
    if ('link' in active) return { node: active.link[step === 1 ? 1 : 0] }
    const own = lanes[lane + step]?.find(item => 'link' in item && item.link[step === 1 ? 0 : 1] === active.node)
    if (own) return own
    // No ribbon to follow, so go to the column itself, past any that is empty.
    for (let next = lane + 2 * step; lanes[next]; next += 2 * step) {
      const items = lanes[next] ?? []
      if (items.length) return items[Math.min(place, items.length - 1)]
    }
    return active
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0
    // With a modifier it is the browser's, such as Alt and left for Back.
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    byKey.current = true
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') pick(along(step))
    else pick(active ? lanes[lane]?.[Math.max(0, Math.min(place + step, (lanes[lane]?.length ?? 1) - 1))] : first)
  }
  const onPointer = (event: PointerEvent) => {
    if (event.type === 'pointerdown') pressed.current = true
    byKey.current = false
    setPicked((event.target as Element).closest('[data-item]')?.getAttribute('data-item') ?? null)
  }

  const box = active && 'node' in active ? byId.get(active.node) : undefined
  const ribbon = active && 'link' in active ? ribbons.find(item => linkKey(item) === picked) : undefined
  const read = box ? readNode(box, columns, format) : ribbon ? readRibbon(ribbon, { source: labelOf(ribbon.source), target: labelOf(ribbon.target), out: byId.get(ribbon.source)?.out ?? null }, format) : undefined
  const at = box ? { x: box.x + BAR_WIDTH / 2, top: box.y - head, bottom: box.y + box.bar }
    : ribbon ? { x: (ribbon.x0 + ribbon.x1) / 2, top: (ribbon.y0 + ribbon.y1) / 2, bottom: (ribbon.y0 + ribbon.y1) / 2 } : undefined

  // On the side with more room. Where there is none, such as beside a node as tall as the drawing, on its middle.
  const beside = at && (Math.max(at.top, height - at.bottom) < LEAST_ROOM ? { top: height / 2, shift: ' translateY(-50%)' }
    : at.top + at.bottom < height ? { top: at.bottom + OFFSET } : { bottom: height - at.top + OFFSET })

  const isOn = ({ source, target }: FlowRibbon) => (ribbon ? ribbon.source === source && ribbon.target === target : box ? box.id === source || box.id === target : false)
  const slotOf = (node: string) => byId.get(node)?.slot ?? 1
  const colour = (node: string) => seriesClass({ slot: slotOf(node) }, 0)
  const fadeId = ({ source, target }: FlowRibbon) => `${id}-${byId.get(source)?.column}-${slotOf(source)}-${slotOf(target)}`
  // One for each pair of colours between two columns, since the ribbons there share their ends.
  const fades = [...new Map(ribbons.filter(({ source, target }) => slotOf(source) !== slotOf(target)).map(item => [fadeId(item), item])).entries()]
  /** A ribbon's outline, or its middle line when it is thin. */
  const shape = ({ x0, y0, x1, y1, thickness }: FlowRibbon) => {
    const ends: [number, number][] = [[x0, y0], [x1, y1]]
    return (thickness < THIN
      ? line().curve(curveBumpX)(ends)
      : area().curve(curveBumpX).x(([x]) => x).y0(([, y]) => y - thickness / 2).y1(([, y]) => y + thickness / 2)(ends)) ?? undefined
  }
  // The thin ones come last, so a wide one never covers them.
  const sorted = [...ribbons].sort((a, b) => b.thickness - a.thickness)
  const labelWidth = Math.max(0, width / columns.length - OFFSET)
  const labelStart = (x: number, align: string) => (align === 'start' ? 0 : align === 'end' ? width - labelWidth : x + BAR_WIDTH / 2 - labelWidth / 2)

  return (
    <>
      <div className="fg-flow__columns" aria-hidden="true">
        {columns.map(({ label }, column) => <span key={column} data-align={alignOf(column, columns.length)}>{label}</span>)}
      </div>
      <div className="fg-chart__canvas" style={{ height }}>
        <p id={`${id}-about`} hidden>
          {`Flow diagram, ${columns.map(({ label }) => label).join(' to ')}. Use the left and right arrow keys to follow the flow, and the up and down arrow keys to move between nodes or links, or turn on View data.`}
        </p>
        <svg
          className="fg-chart__surface"
          width={width}
          height={height}
          role="application"
          aria-label={title}
          aria-describedby={`${id}-about`}
          tabIndex={0}
          onFocus={() => { if (!pressed.current && !active) pick(first) }}
          onBlur={() => { pressed.current = false; setPicked(null) }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          // A finger leaves when it lifts, and what it chose stays to be read.
          onPointerLeave={(event) => { if (event.pointerType !== 'touch') setPicked(null) }}
          // The browser took the finger to scroll the page.
          onPointerCancel={() => { pressed.current = false; setPicked(null) }}
        >
          <defs>
            {fades.map(([fade, { source, target, x0, x1 }]) => (
              <linearGradient key={fade} id={fade} gradientUnits="userSpaceOnUse" x1={x0} x2={x1} y1="0" y2="0">
                <stop className={`fg-chart__fade ${colour(source)}`} offset="0" /><stop className={`fg-chart__fade ${colour(target)}`} offset="1" />
              </linearGradient>
            ))}
          </defs>
          {/* The room around each ribbon is under all of them, so it never takes the pointer from another. */}
          {sorted.map(item => item.thickness < HIT ? <path key={linkKey(item)} className="fg-flow__hit" data-item={linkKey(item)} strokeWidth={HIT - item.thickness} d={shape(item)} /> : null)}
          {sorted.map((item) => {
            const thin = item.thickness < THIN
            const fade = slotOf(item.source) === slotOf(item.target) ? undefined : `url(#${fadeId(item)})`
            return (
              <g key={linkKey(item)} className={`fg-flow__link ${colour(item.source)}`} data-item={linkKey(item)} data-thin={thin ? '' : undefined} data-state={active ? (isOn(item) ? 'on' : 'off') : undefined} data-active={item === ribbon ? '' : undefined}>
                <path className="fg-flow__ribbon" {...thin ? { stroke: fade, strokeWidth: Math.max(LEAST_LINE, item.thickness) } : { fill: fade }} d={shape(item)} />
                {thin ? <path className="fg-flow__hit" strokeWidth={THIN_HIT} d={shape(item)} /> : null}
              </g>
            )
          })}
          {boxes.map((node) => {
            const align = alignOf(node.column, columns.length)
            const reach = Math.min(LABEL_HIT, labelWidth)
            const start = labelStart(node.x, align) + (align === 'start' ? 0 : align === 'end' ? labelWidth - reach : (labelWidth - reach) / 2)
            return (
              <g key={node.id} className={`fg-flow__node ${colour(node.id)}`} data-item={nodeKey(node.id)} data-active={node === box ? '' : undefined}>
                {node.total ? <rect className="fg-flow__bar" x={node.x} y={node.y} width={BAR_WIDTH} height={node.bar} rx={Math.min(3, node.bar / 2)} /> : null}
                <rect className="fg-flow__hit" x={start} y={node.y - head} width={reach} height={head} />
                <rect className="fg-flow__hit" x={node.x + BAR_WIDTH / 2 - HIT / 2} y={node.y} width={HIT} height={node.bar + OFFSET / 2} />
              </g>
            )
          })}
        </svg>
        <div className="fg-flow__labels" aria-hidden="true" data-narrow={narrow ? '' : undefined}>
          {boxes.map(node => (
            <div key={node.id} className="fg-flow__label" data-align={alignOf(node.column, columns.length)} style={{ left: labelStart(node.x, alignOf(node.column, columns.length)), top: node.y - head, width: labelWidth, height: head }}>
              <span>{node.label}</span>{' '}
              {node.total ? <b>{format(node.total.sum)}</b> : <i>No data</i>}
              {node.total?.partial ? <>{' '}<i>partial</i></> : null}
            </div>
          ))}
        </div>
        {read && at && beside ? (
          <div
            ref={tooltip}
            className="fg-chart__tooltip fg-flow__tooltip"
            aria-hidden="true"
            // It moves back by the share of its own width that it moves along, so it stays inside at any width.
            style={{ left: at.x, maxWidth: width, top: beside.top, bottom: beside.bottom, transform: `translateX(-${(at.x / width) * 100}%)${beside.shift ?? ''}` }}
          >
            <span className="fg-chart__meta">{read.over}</span>
            {read.lines.map(({ name, text }, index) => <span key={index}>{name ? `${name} ` : ''}<b>{text}</b></span>)}
            {read.under ? <span className="fg-chart__meta">{read.under}</span> : null}
          </div>
        ) : null}
      </div>
      <p className="fg-sr-only" role="status">{read?.says ?? ''}</p>
    </>
  )
}

/** The drawing or its table, in one place that keeps its width and height. */
const FlowBody = ({ model, title, unit, format, view }: { model: FlowModel; title: string; unit?: string | undefined; format: (value: number) => string; view: ReturnType<typeof useDataView> }) => {
  const { ref, width } = useSize()
  const narrow = width > 0 && width / model.columns.length < NARROW
  const layout = flowLayout(model, { width, head: LINE * (!narrow ? 1 : model.nodes.some(({ total }) => total?.partial) ? 3 : 2) })
  return (
    <div ref={ref} className="fg-flow">
      {view.shown
        // A server's style attribute would break a strict policy, so its table keeps the usual height.
        ? <FlowData model={model} title={title} unit={unit} format={format} height={view.toggle && layout.height + COLUMNS} />
        : width > 0 ? <FlowPlot model={model} title={title} format={format} width={width} narrow={narrow} layout={layout} />
          // Keeps the place until the browser gives the width.
          : <div style={{ height: layout.height + COLUMNS }} />}
    </div>
  )
}

/**
 * How much flows from one stage to the next, such as from a workshop to a tool to a result. Every bar and ribbon is on
 * one scale. The pointer, a finger, or the arrow keys read a node or a link and bring out what touches it. "View data"
 * swaps the drawing for a table of every link and total. No animation.
 */
export function FlowDiagram({
  title,
  headingLevel,
  value,
  change,
  context,
  info,
  columns,
  links,
  formatValue = defaultFormat,
  unit,
  note,
}: FlowDiagramProps) {
  const model = flowModel(columns, links)
  const titleId = useId()
  const view = useDataView()
  if (model.links.every(link => link.value === null)) return <EmptyChart slot="flow-diagram" titleId={titleId} title={title} headingLevel={headingLevel} />
  return (
    <figure data-slot="flow-diagram" className="fg-chart" aria-labelledby={titleId}>
      <ChartHead id={titleId} title={title} level={headingLevel} info={info} value={value} change={change} context={context} data={view.toggle} />
      <FlowBody model={model} title={title} unit={unit} format={formatValue} view={view} />
      {note ? <p className="fg-chart__note">{note}</p> : null}
    </figure>
  )
}
