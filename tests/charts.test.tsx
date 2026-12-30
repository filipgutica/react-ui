// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { LineChart, StackedBarChart } from '@filipgutica/react-ui/charts'

import { axisTicks, latestValue, niceMax, valueTicks } from '../src/charts/chart.js'

afterEach(cleanup)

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

it('axisTicks labels the first, middle, and last rows, each once', () => {
  expect([4, 3, 2, 1, 0].map(count => axisTicks(['W1', 'W2', 'W3', 'W4'].slice(0, count).map(label => ({ label })))))
    .toEqual([['W1', 'W2', 'W4'], ['W1', 'W2', 'W3'], ['W1', 'W2'], ['W1'], []])
})

it.each([[36.84, 40], [0.74, 0.8], [0, 1], [99_000_000, 100_000_000], [120, 120], [230, 300], [1000, 1000]])('niceMax rounds %d up to %d', (max, top) => {
  expect(niceMax(max)).toBe(top)
})

it.each([[1, [0, 1, 2]], [3, [0, 2, 4]], [5, [0, 3, 6]], [11, [0, 6, 12]], [21, [0, 15, 30]], [0, [0, 1]], [9, [0, 5, 10]]])('valueTicks halves a count of %d into whole numbers', (max, ticks) => {
  expect(valueTicks([0, max], value => value.toLocaleString('en-US', { maximumFractionDigits: 0 }))).toEqual(ticks)
})

it('valueTicks drops a middle that would read the same as an end', () => {
  expect(valueTicks([0.4, 0.9], value => value.toFixed(0))).toEqual([0, 1])
})

it('names a chart of one series only in its title, and shows its figure and change', () => {
  render(<LineChart title="Closed" value="34" context="+4 vs prior week" data={data} series={series.slice(0, 1)} />)
  expect(screen.queryByRole('list', { name: 'Key' })).toBeNull()
  expect(screen.getByRole('figure', { name: 'Closed' }).textContent).toContain('Closed34+4 vs prior week')
})
