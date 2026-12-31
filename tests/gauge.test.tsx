// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { Gauge } from '@filipgutica/react-ui/charts'

afterEach(cleanup)

const percent = (value: number) => `${value}%`
const meter = () => {
  const element = screen.getByRole('meter')
  return { now: element.getAttribute('aria-valuenow'), says: element.getAttribute('aria-valuetext'), shows: element.textContent }
}
/** How much of the arc is filled, from 0 to 100, or `undefined` without a fill. */
const filled = (container: HTMLElement) => container.querySelector('.fg-gauge__fill')?.getAttribute('stroke-dasharray')?.split(' ').map(Number)[0]

it('shows a value against its limit, and says both', () => {
  const { container } = render(<Gauge label="Disk" value={40} max={160} formatValue={value => `${value} GB`} />)
  expect(screen.getByRole('meter', { name: 'Disk' })).toBeTruthy()
  expect(meter()).toEqual({ now: '40', says: '40 GB of 160 GB', shows: 'Disk40 GBof 160 GB' })
  expect(filled(container)).toBe(25)
})

it('measures from a minimum other than zero, and names both ends', () => {
  const { container } = render(<Gauge label="Room" value={20} min={15} max={25} />)
  expect(meter()).toEqual({ now: '20', says: '20, from 15 to 25', shows: 'Room2015 to 25' })
  expect(filled(container)).toBe(50)
})

describe('no data and zero', () => {
  it.each([null, undefined, NaN, Infinity])('says no data for %s, never 0', (value) => {
    const { container } = render(<Gauge label="Disk" value={value} max={100} formatValue={percent} />)
    expect(screen.queryByRole('meter')).toBeNull()
    expect(screen.getByRole('img', { name: 'Disk: no data' }).textContent).toBe('DiskNo dataof 100%')
    expect(filled(container)).toBeUndefined()
  })

  it('shows a measured zero as a value, with a mark at the start', () => {
    const { container } = render(<Gauge label="Disk" value={0} max={100} formatValue={percent} />)
    expect(meter()).toEqual({ now: '0', says: '0% of 100%', shows: 'Disk0%of 100%' })
    expect(filled(container)).toBe(0)
  })
})

describe('a value out of range', () => {
  it.each([
    [130, '100', '130%, above 100%', 'Disk130%above 100%', 100],
    [-5, '0', '-5%, below 0%', 'Disk-5%below 0%', undefined],
    [100, '100', '100% of 100%', 'Disk100%of 100%', 100],
  ])('%d keeps its number, and the arc stops at the end', (value, now, says, shows, arc) => {
    const { container } = render(<Gauge label="Disk" value={value} max={100} formatValue={percent} />)
    expect(meter()).toEqual({ now, says, shows })
    expect(filled(container)).toBe(arc)
    expect(container.querySelectorAll('.fg-gauge__past')).toHaveLength(value === 100 ? 0 : 1)
  })
})

describe('a range with no length, such as a limit of zero', () => {
  it.each([
    [0, 0, 0, 'Swap: 0% of 0%', 'Swap0%of 0%', 0],
    [3, 0, 0, 'Swap: 3%, above 0%', 'Swap3%above 0%', 1],
    [5, 5, 5, 'Swap: 5%, from 5% to 5%', 'Swap5%5% to 5%', 0],
  ])('%d from %d to %d keeps the number and the limit as text, with no fill', (value, min, max, name, shows, past) => {
    const { container } = render(<Gauge label="Swap" value={value} min={min} max={max} formatValue={percent} />)
    expect(screen.queryByRole('meter')).toBeNull()
    expect(screen.getByRole('img', { name }).textContent).toBe(shows)
    expect(filled(container)).toBeUndefined()
    expect(container.querySelectorAll('.fg-gauge__past')).toHaveLength(past)
    expect(container.querySelector('[data-empty]')).toBeNull()
  })

  it('still says no data without a value', () => {
    const { container } = render(<Gauge label="Swap" value={null} max={0} formatValue={percent} />)
    expect(screen.getByRole('img', { name: 'Swap: no data' }).textContent).toBe('SwapNo dataof 0%')
    expect(container.querySelector('.fg-gauge__track[data-empty]')).not.toBeNull()
  })
})

it.each([[10, 5], [0, NaN], [0, Infinity]])('refuses a range from %d to %d, which is no range', (min, max) => {
  expect(() => render(<Gauge label="Disk" value={1} min={min} max={max} />)).toThrow(/finite max/)
})

it('a server draws all of it, with no style attribute', () => {
  const html = renderToString(<Gauge label="Disk" value={25} max={100} />)
  expect(html).toContain('stroke-dasharray="25 200"')
  expect(html).not.toContain('style=')
})
