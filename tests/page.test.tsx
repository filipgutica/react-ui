// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'

import { AppHeader, Sparkline, StatTile, StatusLine } from '@filipgutica/react-ui'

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
    ['breaks at a gap, keeps each value in its place, and draws a lone value as a point', [4, 2, null, 4, null, 0], ['M0 24H100', 'M0 0L20 12', 'M60 0h0M100 24h0']],
    ['draws zeros on the baseline', [0, 0, 0], ['M0 24H100', 'M0 24L50 24L100 24', null]],
    ['draws only the baseline without values', [null, NaN], ['M0 24H100', null, null]],
    ['centres a single value', [3], ['M0 24H100', null, 'M50 0h0']],
    ['moves the zero line up for negative values', [-1, 1], ['M0 12H100', 'M0 24L100 0', null]],
  ])('%s', (_, values, expected) => { expect(paths(values)).toEqual(expected) })
})
