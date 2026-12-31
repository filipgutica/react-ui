// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FlowDiagram } from '@filipgutica/react-ui/charts'
import type { FlowColumn, FlowLink } from '@filipgutica/react-ui/charts'

import { flowLayout, flowModel } from '../src/charts/flow-layout.js'

// This DOM has no layout, so the drawing needs a size.
beforeEach(() => vi.stubGlobal('ResizeObserver', class {
  constructor(private readonly onSize: (entries: { contentRect: { width: number; height: number } }[]) => void) {}
  observe() { this.onSize([{ contentRect: { width: 600, height: 200 } }]) }
  disconnect() {}
}))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const columns: FlowColumn[] = [
  { label: 'Workshop', nodes: [{ id: 'north', label: 'North' }, { id: 'south', label: 'South' }] },
  { label: 'Tool', nodes: [{ id: 'saw', label: 'Saw' }, { id: 'lathe', label: 'Lathe' }] },
  { label: 'Result', nodes: [{ id: 'kept', label: 'Kept' }, { id: 'returned', label: 'Returned' }] },
]
const links: FlowLink[] = [
  { source: 'north', target: 'saw', value: 30 },
  { source: 'north', target: 'lathe', value: 10 },
  { source: 'south', target: 'saw', value: 20 },
  { source: 'saw', target: 'kept', value: 45 },
  { source: 'saw', target: 'returned', value: 5 },
  { source: 'lathe', target: 'kept', value: 8 },
]
const at = { width: 600, head: 20 }
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
const draw = (props: Partial<Parameters<typeof FlowDiagram>[0]> = {}) => render(<FlowDiagram title="Requests" columns={columns} links={links} {...props} />)
const rows = () => {
  fireEvent.click(screen.getByRole('button', { name: 'View data' }))
  return within(screen.getByRole('table')).getAllByRole('row').map(row => [...row.children].map(cell => cell.textContent))
}
const plot = () => screen.getByRole('application', { name: 'Requests' })
const press = (...keys: string[]) => {
  for (const key of keys) fireEvent.keyDown(plot(), { key })
  return screen.getByRole('status').textContent
}

describe('the layout', () => {
  it('gives every node a bar as tall as its ribbons, on one scale for all columns', () => {
    const { nodes, ribbons } = flowLayout(flowModel(columns, links), at)
    const scale = nodes.find(({ id }) => id === 'north')!.bar / 40
    expect(ribbons).toHaveLength(6)
    for (const { source, target, value, thickness } of ribbons) expect(thickness, `${source} ${target}`).toBeCloseTo(value * scale)
    for (const [id, total] of [['north', 40], ['south', 20], ['saw', 50], ['lathe', 10], ['kept', 53], ['returned', 5]] as const) {
      const { bar } = nodes.find(node => node.id === id)!
      expect(bar, id).toBeCloseTo(total * scale)
      const touching = (end: 'source' | 'target') => sum(ribbons.filter(ribbon => ribbon[end] === id).map(({ thickness }) => thickness))
      expect(Math.max(touching('source'), touching('target')), id).toBeCloseTo(bar)
    }
  })

  it('stacks the ribbons at a node without an overlap, inside its bar', () => {
    const { nodes, ribbons } = flowLayout(flowModel(columns, links), at)
    for (const { id, y, bar } of nodes) for (const [end, middle] of [['source', 'y0'], ['target', 'y1']] as const) {
      let edge = y
      for (const ribbon of ribbons.filter(item => item[end] === id).sort((a, b) => a[middle] - b[middle])) {
        expect(ribbon[middle] - ribbon.thickness / 2).toBeCloseTo(edge)
        edge = ribbon[middle] + ribbon.thickness / 2
      }
      expect(edge).toBeLessThanOrEqual(y + bar + 1e-6)
    }
  })

  it('keeps the ends of tiny links beside a very large one apart and inside the drawing', () => {
    const many = Array.from({ length: 30 }, (_, index) => ({ id: `t${index}`, label: `Tool ${index}` }))
    const { nodes, ribbons, height } = flowLayout(flowModel(
      [{ label: 'Workshop', nodes: [{ id: 'north', label: 'North' }] }, { label: 'Tool', nodes: many }],
      many.map(({ id }, index) => ({ source: 'north', target: id, value: index === 0 ? 1_000_000 : 1 })),
    ), at)
    const targets = nodes.filter(({ column }) => column === 1)
    for (const [index, node] of targets.entries()) {
      expect(node.bar).toBeGreaterThanOrEqual(2)
      expect(node.y + node.bar).toBeLessThanOrEqual(height)
      const next = targets[index + 1]
      if (next) expect(next.y - at.head).toBeGreaterThanOrEqual(node.y + node.bar)
    }
    expect(ribbons).toHaveLength(30)
    // They keep their true height, so all of them end inside the node.
    const north = nodes[0]!
    expect(Math.max(...ribbons.map(({ y0 }) => y0))).toBeLessThanOrEqual(north.y + north.bar)
  })

  it('draws nothing out of place when every value is zero', () => {
    const { nodes, ribbons, height } = flowLayout(flowModel(columns, links.map(link => ({ ...link, value: 0 }))), at)
    expect(ribbons).toEqual([])
    expect([height, ...nodes.flatMap(({ x, y, bar }) => [x, y, bar])].every(Number.isFinite)).toBe(true)
  })
})

describe('View data', () => {
  it('lists every link, then the total on each side of every node', () => {
    draw()
    expect(rows()).toEqual([
      ['From', 'To', 'Value'],
      ['North', 'Saw', '30'], ['North', 'Lathe', '10'], ['South', 'Saw', '20'],
      ['Saw', 'Kept', '45'], ['Saw', 'Returned', '5'], ['Lathe', 'Kept', '8'],
      ['North', 'All', '40'], ['South', 'All', '20'],
      ['All', 'Saw', '50'], ['Saw', 'All', '50'], ['All', 'Lathe', '10'], ['Lathe', 'All', '8'],
      ['All', 'Kept', '53'], ['All', 'Returned', '5'],
    ])
  })

  it('keeps no data apart from zero, and says when a total lacks a part', () => {
    draw({ columns: columns.slice(0, 2), links: [{ source: 'north', target: 'saw', value: 30 }, { source: 'north', target: 'lathe', value: null }, { source: 'south', target: 'saw', value: 0 }] })
    expect(rows().slice(1)).toEqual([
      ['North', 'Saw', '30'], ['North', 'Lathe', '–'], ['South', 'Saw', '0'],
      ['North', 'All', '30 partial'], ['South', 'All', '0'], ['All', 'Saw', '30'], ['All', 'Lathe', '–'],
    ])
    expect(screen.getAllByRole('img', { name: 'no data' })).toHaveLength(2)
  })
})

it('labels every node with its total, a node with no value as no data, and a measured zero as 0', () => {
  const { container } = draw({ columns: columns.slice(0, 2), links: [{ source: 'north', target: 'saw', value: 0 }, { source: 'south', target: 'lathe', value: null }, { source: 'north', target: 'lathe', value: 4 }] })
  expect([...container.querySelectorAll('.fg-flow__label')].map(label => label.textContent)).toEqual(['North 4', 'South No data', 'Saw 0', 'Lathe 4 partial'])
  // A zero keeps a thin mark, and no data has none.
  expect(container.querySelectorAll('.fg-flow__bar')).toHaveLength(3)
})

// Two links come in to the saw and two go out. `undefined` leaves the link out.
it.each([
  ['in is unknown', [null, undefined], [8, undefined], 'Saw 8 partial', 'Tool Saw: 8 partial, in no data, out 8'],
  ['in is smaller and lacks a part', [5, null], [8, undefined], 'Saw 8 partial', 'Tool Saw: 8 partial, in 5 partial, out 8'],
  ['out is smaller and lacks a part', [8, undefined], [5, null], 'Saw 8 partial', 'Tool Saw: 8 partial, in 8, out 5 partial'],
  ['out lacks a part, and in is complete and the same', [8, undefined], [8, null], 'Saw 8', 'Tool Saw: 8, in 8, out 8 partial'],
  ['nothing goes out', [8, undefined], [undefined, undefined], 'Saw 8', 'Tool Saw: 8'],
  ['both are unknown', [null, undefined], [null, undefined], 'Saw No data', 'Tool Saw: no data'],
] as const)('says how complete the total of a node is when %s', (_name, into, out, label, says) => {
  const some = (value: number | null | undefined, source: string, target: string): FlowLink[] => value === undefined ? [] : [{ source, target, value }]
  const { container } = draw({ links: [
    ...some(into[0], 'north', 'saw'), ...some(into[1], 'south', 'saw'), ...some(out[0], 'saw', 'kept'), ...some(out[1], 'saw', 'returned'),
    // So the diagram has something to draw in each case.
    { source: 'north', target: 'lathe', value: 1 },
  ] })
  expect([...container.querySelectorAll('.fg-flow__label')].map(item => item.textContent)).toContain(label)
  fireEvent.pointerMove(container.querySelector('[data-item=\'{"node":"saw"}\'] .fg-flow__hit')!, { pointerType: 'mouse' })
  expect(screen.getByRole('status').textContent).toBe(says)
})

describe('the keyboard', () => {
  it('follows the flow with left and right, and moves in a column or between links with up and down', () => {
    draw()
    fireEvent.focus(plot())
    expect(screen.getByRole('status').textContent).toBe('Workshop North: 40')
    expect(press('ArrowRight')).toBe('North to Saw: 30, 75% of North')
    expect(press('ArrowDown')).toBe('North to Lathe: 10, 25% of North')
    expect(press('ArrowRight')).toBe('Tool Lathe: 10, in 10, out 8')
    expect(press('ArrowUp')).toBe('Tool Saw: 50')
    expect(press('ArrowRight', 'ArrowDown', 'ArrowRight')).toBe('Result Returned: 5')
    expect(press('ArrowRight', 'ArrowDown')).toBe('Result Returned: 5')
    expect(press('ArrowLeft', 'ArrowLeft')).toBe('Tool Saw: 50')
    expect(press('Escape')).toBe('')
  })

  it('leaves an arrow with a modifier to the browser, such as Alt and left for Back', () => {
    draw()
    fireEvent.focus(plot())
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) expect(fireEvent.keyDown(plot(), { key: 'ArrowRight', [modifier]: true }), modifier).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('Workshop North: 40')
    expect(fireEvent.keyDown(plot(), { key: 'ArrowRight' })).toBe(false)
  })

  it('reaches every node and drawn link', () => {
    draw()
    fireEvent.focus(plot())
    const seen = new Set<string | null>([screen.getByRole('status').textContent])
    for (let lane = 0; lane < 5; lane += 1) {
      for (let step = 0; step < 4; step += 1) seen.add(press('ArrowUp'))
      for (let step = 0; step < 4; step += 1) seen.add(press('ArrowDown'))
      seen.add(press('ArrowRight'))
    }
    expect(seen.size).toBe(6 + links.length)
  })

  it('passes a node with no link to draw, so the columns after it stay in reach', () => {
    draw({ links: [{ source: 'north', target: 'saw', value: null }, { source: 'saw', target: 'kept', value: 3 }] })
    fireEvent.focus(plot())
    expect(press('ArrowRight')).toBe('Tool Saw: 3 partial, in no data, out 3')
    expect(press('ArrowLeft')).toBe('Workshop North: no data')
  })

  it('keeps what is read out while its value changes, and ends it when it goes away', () => {
    const { rerender } = draw()
    fireEvent.focus(plot())
    press('ArrowRight')
    rerender(<FlowDiagram title="Requests" columns={columns} links={links.map(link => ({ ...link, value: 10 }))} />)
    expect(screen.getByRole('status').textContent).toBe('North to Saw: 10, 50% of North')
    rerender(<FlowDiagram title="Requests" columns={columns} links={links.slice(1)} />)
    expect(screen.getByRole('status').textContent).toBe('')
  })
})

it('reads a link or a node under the pointer, and a finger keeps what it chose', () => {
  const { container } = draw()
  const status = screen.getByRole('status')
  const link = container.querySelector('.fg-flow__link .fg-flow__ribbon')!
  fireEvent.pointerMove(link, { pointerType: 'mouse' })
  expect(status.textContent).toMatch(/ to .*: \d+, \d+% of /)
  fireEvent.pointerLeave(plot(), { pointerType: 'mouse' })
  expect(status.textContent).toBe('')
  fireEvent.pointerDown(container.querySelector('.fg-flow__node .fg-flow__hit')!, { pointerType: 'touch' })
  fireEvent.focus(plot())
  fireEvent.pointerLeave(plot(), { pointerType: 'touch' })
  expect(status.textContent).toBe('Workshop North: 40')
})

it('ends the reading when the browser takes a finger to scroll, and still reads on the next focus', () => {
  const { container } = draw()
  fireEvent.pointerDown(container.querySelector('.fg-flow__node .fg-flow__hit')!, { pointerType: 'touch' })
  fireEvent.pointerCancel(plot(), { pointerType: 'touch' })
  expect(screen.getByRole('status').textContent).toBe('')
  fireEvent.focus(plot())
  expect(screen.getByRole('status').textContent).toBe('Workshop North: 40')
})

it.each([
  ['no column', [], []],
  ['no link', columns, []],
  ['one node on its own', [{ label: 'Workshop', nodes: [{ id: 'north', label: 'North' }] }], []],
  ['no measured link', columns, [{ source: 'north', target: 'saw', value: null }]],
])('says there is no data with %s', (_name, some, none) => {
  draw({ columns: some, links: none })
  expect(screen.getByRole('figure', { name: 'Requests' }).textContent).toBe('RequestsNo data to show.')
})

it('starts to draw when data arrives after an empty start', () => {
  const { rerender } = draw({ links: [] })
  rerender(<FlowDiagram title="Requests" columns={columns} links={links} />)
  expect(plot().querySelectorAll('.fg-flow__link')).toHaveLength(6)
})

it.each([
  ['the same id twice', [...columns, { label: 'More', nodes: [{ id: 'north', label: 'North' }] }], links, /two nodes with the id "north"/],
  ['a link to an unknown node', columns, [{ source: 'north', target: 'drill', value: 1 }], /"drill"/],
  ['a link that skips a column', columns, [{ source: 'north', target: 'kept', value: 1 }], /next column/],
  ['the same link twice', columns, [links[0]!, links[0]!], /twice/],
  ['a negative value', columns, [{ source: 'north', target: 'saw', value: -1 }], /negative/],
])('refuses %s', (_name, some, wrong, message) => {
  expect(() => flowModel(some, wrong)).toThrow(message)
})

it('a server shows every value in the table, with no button that needs a script and no style attribute', () => {
  const html = renderToString(<FlowDiagram title="Requests" columns={columns} links={links} />)
  expect(html).toContain('<table')
  expect(html).not.toContain('<button')
  expect(html).not.toContain('style=')
})
