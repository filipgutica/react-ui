// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { LineChart, StackedBarChart } from '@filipgutica/react-ui/charts'

import { latestValue, niceMax, valueAxis } from '../src/charts/chart.js'
import { defaultFormat } from '../src/lib/format.js'
import { axisRows } from '../src/charts/plot.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Gives plots a size, which this DOM does not have. */
const sizePlots = () => vi.stubGlobal('ResizeObserver', class {
  constructor(private readonly onSize: (entries: { contentRect: { width: number; height: number } }[]) => void) {}
  observe() { this.onSize([{ contentRect: { width: 300, height: 200 } }]) }
  disconnect() {}
})

const series = [{ key: 'north', label: 'North' }, { key: 'south', label: 'South' }, { key: 'shared', label: 'Shared' }] as const
const data = [{ label: 'W1', north: 2, south: 3, shared: null }, { label: 'W2', north: 0, south: null }]
const rows = () => {
  fireEvent.click(screen.getByRole('button', { name: 'View data' }))
  return within(screen.getByRole('table')).getAllByRole('row').map(row => row.textContent)
}

describe('LineChart', () => {
  it('gives each latest value, its period when that is older, and says when there is none', () => {
    render(<LineChart title="Closed" data={data} series={series} />)
    const key = within(screen.getByRole('list', { name: 'Key' })).getAllByRole('listitem')
    expect(key.map(item => item.textContent)).toEqual(['North0', 'South3W1', 'Sharedno data'])
  })

  it('keeps a gap apart from a zero in View data', () => {
    render(<LineChart title="Closed" data={data} series={series} categoryLabel="Week" />)
    expect(rows()).toEqual(['WeekNorthSouthShared', 'W123–', 'W20––'])
    expect(screen.getAllByRole('img', { name: 'no data' })).toHaveLength(3)
  })

  it('refuses a fourth series, which would repeat a colour', () => {
    expect(() => render(<LineChart title="Closed" data={[]} series={[...series, { key: 'other', label: 'Other' }]} />)).toThrow(/up to 3 series/)
  })

  it('says there is no data while a filter leaves no series, then draws again', () => {
    const { rerender } = render(<LineChart title="Closed" data={data} series={series.slice(0, 0)} />)
    expect(screen.getByRole('figure', { name: 'Closed' }).textContent).toBe('ClosedNo data to show.')
    rerender(<LineChart title="Closed" data={data} series={series} />)
    expect(screen.getByRole('button', { name: 'View data' })).toBeTruthy()
  })
})

it('StackedBarChart tells a partial total and a missing one from a measured zero in View data', () => {
  render(<StackedBarChart title="Requests" data={[{ label: 'W1', north: 1500, south: 20 }, { label: 'W2', north: 1500, south: null }, { label: 'W3' }, { label: 'W4', north: 0, south: 0 }]} series={series.slice(0, 2)} />)
  expect(rows().slice(1)).toEqual(['W11,500201,520', 'W21,500–1,500 partial', 'W3–––', 'W4000'])
})

it('latestValue passes gaps and stops at zero', () => {
  expect(latestValue([{ label: 'W1', a: 4 }, { label: 'W2', a: 0 }, { label: 'W3', a: null }], 'a')).toEqual({ value: 0, label: 'W2' })
  expect(latestValue([{ label: 'W1', a: null }, { label: 'W2' }], 'a')).toBeNull()
})

it('axisRows picks the first, middle, and last rows, each once', () => {
  expect([4, 3, 2, 1, 0].map(axisRows)).toEqual([[0, 1, 3], [0, 1, 2], [0, 1], [0], []])
})

it.each([[36.84, 40], [0.74, 0.8], [0, 1], [99_000_000, 100_000_000], [120, 120], [230, 300], [1000, 1000]])('niceMax rounds %d up to %d', (max, top) => {
  expect(niceMax(max)).toBe(top)
})

const axis = (values: number[], format = defaultFormat) => valueAxis(values, format).ticks.map(({ value, label }) => [value, label])

it.each([[1, [0, 1, 2]], [3, [0, 2, 4]], [5, [0, 3, 6]], [11, [0, 6, 12]], [21, [0, 15, 30]], [0, [0, 1, 2]], [9, [0, 5, 10]]])('valueAxis halves a count of %d into whole numbers', (max, ticks) => {
  expect(axis([0, max], value => value.toFixed(0))).toEqual(ticks.map(tick => [tick, String(tick)]))
})

it('valueAxis keeps three gridlines, tells a small value from zero, and goes below it', () => {
  expect(axis([0.4, 0.9], value => value.toFixed(0))).toEqual([[0, '0'], [0.5, ''], [1, '1']])
  expect(axis([0.001, 0.002])).toEqual([[0, '0'], [0.001, '0.001'], [0.002, '0.002']])
  expect(axis([-3, 5])).toEqual([[-4, '-4'], [0, '0'], [6, '6']])
})

it('a server shows every value in the table, with no button that needs a script and no style attribute', () => {
  for (const html of [<LineChart title="Closed" info="By day." data={data} series={series} />, <StackedBarChart title="Closed" data={data} series={series} orientation="horizontal" />].map(chart => renderToString(chart))) {
    expect(html).toContain('<table')
    expect(html).not.toContain('<button')
    expect(html).not.toContain('style=')
  }
})

it('names a chart of one series only in its title, and shows its figure and change', () => {
  render(<LineChart title="Closed" value="34" context="+4 vs prior week" data={data} series={series.slice(0, 1)} />)
  expect(screen.queryByRole('list', { name: 'Key' })).toBeNull()
  expect(screen.getByRole('figure', { name: 'Closed' }).textContent).toContain('Closed34+4 vs prior week')
})

it.each(['vertical', 'horizontal'] as const)('keeps %s bars with parts on both sides of zero inside the plot, and apart', (orientation) => {
  sizePlots()
  const { container } = render(<StackedBarChart title="Change" orientation={orientation} data={[{ label: 'W1', north: 10, south: -10 }]} series={series.slice(0, 2)} />)
  const [start, size, room] = orientation === 'vertical' ? ['y', 'height', 200] as const : ['x', 'width', 300] as const
  const bars = [...container.querySelectorAll('.fg-chart__bar rect')].map(bar => [Number(bar.getAttribute(start)), Number(bar.getAttribute(start)) + Number(bar.getAttribute(size))] as const).sort(([a], [b]) => a - b)
  expect(bars).toHaveLength(2)
  expect(bars[0]![0]).toBeGreaterThanOrEqual(0)
  expect(bars[1]![0]).toBeGreaterThanOrEqual(bars[0]![1])
  expect(bars[1]![1]).toBeLessThanOrEqual(room)
})

it('keeps the row that is read out while its values change, and ends it when a filter takes it away', () => {
  sizePlots()
  const weeks = (values: number[]) => values.map((north, index) => ({ label: `W${index + 1}`, north }))
  const chart = (values: number[]) => <LineChart title="Closed" data={weeks(values)} series={series.slice(0, 1)} />
  const { rerender } = render(chart([1, 2, 3]))
  const plot = screen.getByRole('application', { name: 'Closed' })
  fireEvent.focus(plot)
  fireEvent.keyDown(plot, { key: 'ArrowRight' })
  rerender(chart([1, 5, 3]))
  expect(screen.getByRole('status').textContent).toBe('W2: North 5')
  rerender(chart([1]))
  rerender(chart([1, 5, 3]))
  expect(screen.getByRole('status').textContent).toBe('')
})

it('View data follows a filter when two rows share a label', () => {
  const day = (label: string, north: number) => ({ label, north })
  const chart = (rows: ReturnType<typeof day>[]) => <LineChart title="Closed" data={rows} series={series.slice(0, 1)} />
  const { rerender } = render(chart([day('Mon', 1), day('Mon', 2), day('Tue', 3)]))
  expect(rows()).toHaveLength(4)
  rerender(chart([day('Tue', 3)]))
  expect(within(screen.getByRole('table')).getAllByRole('row').map(row => row.textContent)).toEqual(['PeriodNorth', 'Tue3'])
})

it('keeps the mark of a measured zero inside a plot whose other bars are negative', () => {
  sizePlots()
  const { container } = render(<StackedBarChart title="Change" orientation="horizontal" data={[{ label: 'W1', north: -5 }, { label: 'W2', north: 0 }]} series={series.slice(0, 1)} />)
  const mark = container.querySelector('.fg-chart__zero')!
  expect(Number(mark.getAttribute('x')) + Number(mark.getAttribute('width'))).toBe(300)
})

it('fills a line on its own only while every line drawn stays at or above zero', () => {
  sizePlots()
  const fills = (prior: readonly [number, number]) => {
    const { container, unmount } = render(<LineChart title="Closed" data={[{ label: 'W1', north: 8, south: prior[0] }, { label: 'W2', north: 9, south: prior[1] }]} series={[series[0], { ...series[1], quiet: true }]} />)
    const count = container.querySelectorAll('.fg-chart__area').length
    unmount()
    return count
  }
  expect(fills([1, 2])).toBe(1)
  expect(fills([-1, 2])).toBe(0)
})

it('gives each quiet line its own dashes, on the plot and in the key', () => {
  sizePlots()
  const { container } = render(<LineChart title="Closed" data={[{ label: 'W1', north: 2, south: 3, shared: 4 }, { label: 'W2', north: 3, south: 4, shared: 5 }]} series={series.map(item => ({ ...item, quiet: true }))} />)
  const dashes = (selector: string) => [...container.querySelectorAll(selector)].map(item => item.getAttribute('data-dash')).filter(Boolean)
  expect(dashes('.fg-chart__curve')).toEqual(['1', '2', '3'])
  expect(dashes('.fg-chart__dash')).toEqual(['1', '2', '3'])
})
