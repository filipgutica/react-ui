// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AppHeader, BarList, Change, CoverageStrip, Sparkline, StatTile, StatusLine } from '@filipgutica/react-ui'

afterEach(cleanup)

it('AppHeader starts with a skip link that moves focus to main and leaves the address, which a hash router reads', async () => {
  location.hash = '#/overview'
  render(<><AppHeader brand="Desk" links={[{ label: 'Overview', href: '#/overview', current: true }, { label: 'Log', href: '#/log' }]} /><main id="main">Page</main></>)
  await userEvent.tab()
  expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Skip to content' }))
  await userEvent.keyboard('{Enter}')
  expect(document.activeElement).toBe(screen.getByRole('main'))
  expect(location.hash).toBe('#/overview')
  expect(screen.getAllByRole('link', { current: 'page' }).map(link => link.textContent)).toEqual(['Overview'])
})

it('StatusLine names its icon, so colour is not the only sign', () => {
  render(<StatusLine tone="warning">One report is late.</StatusLine>)
  expect(screen.getByRole('img', { name: 'Warning' })).toBeTruthy()
})

describe('StatTile with a trend', () => {
  const trend = <Sparkline values={[4, null, 2]} label="Daily, 1 to 3 March" />

  it('reads as one link: label, value, context, and trend', () => {
    render(<StatTile label="Closed" value={0} context={0} trend={trend} href="#daily" />)
    expect(screen.getByRole('link', { name: /^Closed ?, 0 ?, 0 ?, Daily, 1 to 3 March, 1 of 3 without data$/ })).toBeTruthy()
  })

  it('pairs the label with each part when it is no control', () => {
    render(<StatTile label="Closed" value={0} context={0} trend={trend} />)
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['Closed'])
    expect(screen.getAllByRole('definition').map(part => part.textContent)).toEqual(['0', '0', 'Daily, 1 to 3 March'])
  })
})

describe('Sparkline', () => {
  const paths = (values: (number | null)[]) => {
    const { container } = render(<Sparkline values={values} label="Daily" />)
    return ['base', 'line', 'point'].map(part => container.querySelector(`.fg-sparkline__${part}`)?.getAttribute('d') ?? null)
  }

  it.each<[string, (number | null)[], (string | null)[]]>([
    ['breaks at a gap, keeps each value in its place, and draws a lone value as a point', [4, 2, null, 4, null, 0], [null, 'M0 0L20 12', 'M60 0h0M100 24h0']],
    ['draws zeros at the foot', [0, 0, 0], [null, 'M0 24L50 24L100 24', null]],
    ['draws only the baseline without values', [null, NaN], ['M0 24H100', null, null]],
    ['centres a single value', [3], [null, null, 'M50 0h0']],
    ['keeps a small change small', [100, 99], [null, 'M0 0L100 1.14', null]],
    ['moves the zero line up for negative values', [-1, 1], ['M0 12H100', 'M0 24L100 0', null]],
  ])('%s', (_, values, expected) => { expect(paths(values)).toEqual(expected) })

  it('fills only under the line, so a gap has no fill', () => {
    const { container } = render(<Sparkline values={[4, 2, null, 0, 4]} label="Daily" />)
    expect(container.querySelector('.fg-sparkline__area')?.getAttribute('d')).toBe('M0 24L0 0L25 12V24ZM75 24L75 24L100 0V24Z')
  })

  it('draws a bar for each value from zero, a stub for a zero, and nothing for a gap', () => {
    const { container } = render(<Sparkline kind="bar" values={[4, null, 0, 2]} label="Daily" hideLabel data-kind="custom" />)
    // The styles size the bars by this, so a caller cannot replace it.
    expect(container.querySelector('.fg-sparkline')?.getAttribute('data-kind')).toBe('bar')
    expect(container.querySelector('.fg-sparkline__bars')?.getAttribute('d')).toBe('M12.5 24v-20M62.5 24v0M87.5 24v-10')
    expect(container.textContent).toBe('')
    expect(screen.getByRole('img', { name: 'Daily, 1 of 4 without data' })).toBeTruthy()
  })
})

it('Change says its direction and whether it is better, which its colour shows', () => {
  render(<><StatTile label="Errors" value="0.3%" change={<Change direction="down" tone="good">6%</Change>} context="vs prior 7 days" onClick={() => {}} /><Change direction="up">2</Change></>)
  expect(screen.getByRole('button').textContent).toBe('Errors, 0.3%, down 6%, better vs prior 7 days')
  expect(screen.getByText('2').textContent).toBe('up 2')
})

describe('CoverageStrip', () => {
  it('counts what came against what was due, and draws missing, due, and not due apart', () => {
    const { container } = render(<CoverageStrip values={[null, true, false, true]} label="North" />)
    expect(screen.getByRole('img', { name: 'North, 2 of 3 recorded' })).toBeTruthy()
    const bars = [...container.querySelectorAll('rect')].map(bar => [Math.floor(Number(bar.getAttribute('x'))), Number(bar.getAttribute('height')), bar.hasAttribute('data-missing')])
    expect(bars).toEqual([[1, 10, false], [2, 3, true], [3, 10, false]])
  })

  it('says when nothing was due, not that everything is missing', () => {
    render(<CoverageStrip values={[null, null]} label="Annex" />)
    expect(screen.getByRole('img', { name: 'Annex, none due' })).toBeTruthy()
  })
})

describe('BarList', () => {
  const items = [{ value: 'north', label: 'North', amount: 8 }, { value: 'tools', label: 'Tools', amount: 0 }, { value: 'south', label: 'South', amount: 2 }, { value: 'annex', label: 'Annex', amount: null }]
  const widths = (container: HTMLElement) => [...container.querySelectorAll('.fg-bar-list__bar')].map(bar => Number(bar.getAttribute('width')))

  it('scales bars to the largest item, not the total, and tells zero from no data', () => {
    const { container } = render(<BarList label="By workshop" total={{ value: 'all', label: 'All', amount: 10 }} items={items} formatValue={amount => `${amount} h`} />)
    expect(screen.getAllByRole('listitem').map(row => row.textContent)).toEqual(['All 10 h', 'North 8 h', 'Tools 0 h', 'South 2 h', 'Annex No data'])
    expect(widths(container)).toEqual([100, 0, 25])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('draws empty bars when every amount is zero', () => {
    const { container } = render(<BarList label="By workshop" items={items.slice(1, 2)} />)
    expect(widths(container)).toEqual([0])
  })

  it('filters from the keyboard, and stays quiet for the row that is on', async () => {
    const change = vi.fn()
    render(<BarList label="By workshop" items={items} value="north" onValueChange={change} />)
    expect(screen.getByRole('button', { pressed: true }).textContent).toBe('North 8')
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(change.mock.calls).toEqual([['tools']])
  })
})
