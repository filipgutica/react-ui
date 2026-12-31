import type { FlowColumn, FlowLink, FlowNode } from './types.js'

/** What the links on one side of a node add up to. `null` when there are none. Its sum is `null` when none of them has a value. */
export type FlowSide = { sum: number | null; partial: boolean } | null
/** What a node adds up to. `null` when neither side has a value. */
export type FlowTotal = { sum: number; partial: boolean } | null

export interface FlowModelNode extends FlowNode {
  /** The place of its column, and its place in there. */
  column: number
  place: number
  in: FlowSide
  out: FlowSide
  /** The larger side, which sets the height of its bar. It is partial when a link on either side has no value. */
  total: FlowTotal
}

export interface FlowModel {
  columns: readonly FlowColumn[]
  nodes: readonly FlowModelNode[]
  /** By column, then in the order of the nodes at their two ends. */
  links: readonly FlowLink[]
}

const sideOf = (links: readonly FlowLink[]): FlowSide => {
  if (!links.length) return null
  const known = links.flatMap(({ value }) => (value === null ? [] : [value]))
  return { sum: known.length ? known.reduce((sum, value) => sum + value, 0) : null, partial: known.length < links.length }
}

const totalOf = (into: FlowSide, out: FlowSide): FlowTotal => {
  const sides = [into, out].filter(side => side !== null)
  const sums = sides.flatMap(({ sum }) => (sum === null ? [] : [sum]))
  if (!sums.length) return null
  // A complete side vouches for the same sum on the other, since what comes in goes out.
  const settled = sums.length === 2 && sums[0] === sums[1] && sides.some(({ partial }) => !partial)
  return { sum: Math.max(...sums), partial: !settled && sides.some(({ partial }) => partial) }
}

/** Checks a flow once, at the component boundary, and adds up each side of every node. */
export const flowModel = (columns: readonly FlowColumn[], links: readonly FlowLink[]): FlowModel => {
  const places = new Map<string, { column: number; place: number }>()
  columns.forEach(({ nodes }, column) => nodes.forEach(({ id }, place) => {
    if (places.has(id)) throw new RangeError(`FlowDiagram has two nodes with the id "${id}".`)
    places.set(id, { column, place })
  }))
  const placeOf = (id: string) => {
    const place = places.get(id)
    if (!place) throw new RangeError(`FlowDiagram has a link to "${id}", which is not a node.`)
    return place
  }
  const seen = new Set<string>()
  const sorted = links.map((link) => {
    const [source, target] = [placeOf(link.source), placeOf(link.target)]
    const name = `"${link.source}" to "${link.target}"`
    if (target.column !== source.column + 1) throw new RangeError(`FlowDiagram links a node to one in the next column; ${name} does not.`)
    if (seen.has(name)) throw new RangeError(`FlowDiagram has the link from ${name} twice.`)
    seen.add(name)
    const value = link.value !== null && Number.isFinite(link.value) ? link.value : null
    if (value !== null && value < 0) throw new RangeError(`FlowDiagram cannot draw a negative value; ${name} is ${value}.`)
    return { link: { ...link, value }, source, target }
  }).sort((a, b) => a.source.column - b.source.column || a.source.place - b.source.place || a.target.place - b.target.place).map(({ link }) => link)

  return {
    columns,
    links: sorted,
    nodes: columns.flatMap(({ nodes }, column) => nodes.map((node, place) => {
      const sides = { in: sideOf(sorted.filter(({ target }) => target === node.id)), out: sideOf(sorted.filter(({ source }) => source === node.id)) }
      return { ...node, ...sides, column, place, total: totalOf(sides.in, sides.out) }
    })),
  }
}

export interface FlowBox extends FlowModelNode {
  /** The left edge and the top of its bar. The label is above it. */
  x: number
  y: number
  /** The height of its bar. Zero for a node with no data. */
  bar: number
}

export interface FlowRibbon {
  source: string
  target: string
  value: number
  x0: number
  x1: number
  /** Its middle at each end. */
  y0: number
  y1: number
  /** Its height, on the scale of the bars. */
  thickness: number
}

export const BAR_WIDTH = 10
/** The height of the column with the largest total, without the least heights, labels, and gaps. */
const BARS = 160
/** The least height of a bar, so a small value shows. */
const MIN_BAR = 2
/** Between a node and the label of the one below. */
const GAP = 10

/**
 * Places the nodes and ribbons. The columns are given, so this needs no search for them: one scale for every bar and
 * ribbon, and a height that grows with the labels, so they never meet.
 */
export const flowLayout = ({ columns, nodes, links }: FlowModel, { width, head }: { width: number; head: number }) => {
  const sumOf = (column: number) => nodes.reduce((sum, node) => sum + (node.column === column ? node.total?.sum ?? 0 : 0), 0)
  const largest = Math.max(0, ...columns.map((_, column) => sumOf(column)))
  const scale = largest > 0 ? BARS / largest : 0

  const barOf = (total: FlowTotal) => (total ? Math.max(MIN_BAR, total.sum * scale) : 0)
  const heights = columns.map((_, column) => nodes.filter(node => node.column === column).reduce((sum, { total }, place) => sum + (place ? GAP : 0) + head + barOf(total), 0))
  const height = Math.max(0, ...heights)

  const boxes = columns.flatMap((_, column): FlowBox[] => {
    let top = (height - (heights[column] ?? 0)) / 2
    const x = columns.length > 1 ? (column / (columns.length - 1)) * (width - BAR_WIDTH) : 0
    return nodes.filter(node => node.column === column).map((node) => {
      const box = { ...node, x, y: top + head, bar: barOf(node.total) }
      top = box.y + box.bar + GAP
      return box
    })
  })

  const byId = new Map(boxes.map(box => [box.id, box]))
  /** Where the next ribbon starts on each side of a node. Below the least height, the ribbons share its middle. */
  const next = new Map<string, number>()
  const take = (side: 'in' | 'out', box: FlowBox, thickness: number) => {
    const key = `${side} ${box.id}`
    const start = next.get(key) ?? box.y + (box.bar - (box.total?.sum ?? 0) * scale) / 2
    next.set(key, start + thickness)
    return start + thickness / 2
  }
  const ribbons = links.flatMap(({ source, target, value }): FlowRibbon[] => {
    const [from, to] = [byId.get(source), byId.get(target)]
    if (!value || !from || !to) return []
    const thickness = value * scale
    return [{ source, target, value, x0: from.x + BAR_WIDTH, x1: to.x, y0: take('out', from, thickness), y1: take('in', to, thickness), thickness }]
  })
  return { nodes: boxes, ribbons, head, height }
}
