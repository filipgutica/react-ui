import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const figure = (page: Page, name: string) => page.getByRole('figure', { name })
/** The drawing of a chart, which takes focus. */
const plot = (page: Page, name: string) => figure(page, name).locator('.recharts-surface').first()

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?example=analytics')
  await expect(plot(page, 'Closed each day')).toBeVisible()
})
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`fits every width and is accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const width of [1280, 390, 320]) {
      for (const shown of [false, true]) {
      for (const toggle of await page.getByRole('button', { name: 'View data' }).all()) if ((await toggle.getAttribute('aria-pressed') === 'true') !== shown) await toggle.click()
      await page.setViewportSize({ width, height: 900 })
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${width}px`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width)
      }
    }
  })
}

test('reads each period with the arrow keys, says when one has no data, and goes quiet on Escape', async ({ page }) => {
  const status = figure(page, 'Closed each day').getByRole('status')
  await plot(page, 'Closed each day').focus()
  await expect(plot(page, 'Closed each day')).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(/^2 March: North workshop 4, South workshop 3$/)
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText('3 March: North workshop no data, South workshop 4')
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(/^4 March: North workshop 0, South workshop 5$/)
  await page.keyboard.press('Escape')
  await expect(status).toBeEmpty()
})

test('moves down and up the rows of horizontal bars as its description says, and names what is missing', async ({ page }) => {
  const chart = figure(page, 'Requests by workshop')
  await expect(chart.locator('desc')).toContainText('left arrow key to move down the rows and the right arrow key to move up')
  await expect(chart.locator('.recharts-cartesian-axis-tick-label', { hasText: 'partial' })).toHaveText(['6 partial'])
  await expect(chart.locator('.recharts-cartesian-axis-tick-label', { hasText: 'No data' })).toHaveCount(1)
  const status = chart.getByRole('status')
  await plot(page, 'Requests by workshop').focus()
  await expect(status).toHaveText('North: Closed 28, Open 9')
  await page.keyboard.press('ArrowLeft')
  await expect(status).toHaveText('Tools: Closed 6, Open no data')
  await page.keyboard.press('ArrowLeft')
  await expect(status).toHaveText('Annex: Closed no data, Open no data')
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText('Tools: Closed 6, Open no data')
})

test('breaks a line at a gap, keeps a filtered line in its colour, and says when nothing is left', async ({ page }) => {
  const chart = figure(page, 'Closed each day')
  const line = chart.locator('.recharts-line-curve')
  // Two runs, so the path moves twice.
  expect((await line.first().getAttribute('d'))!.match(/M/g)).toHaveLength(2)
  const green = await line.nth(1).evaluate(element => getComputedStyle(element).stroke)
  await page.getByRole('group', { name: 'Workshops' }).getByRole('button', { name: 'South' }).click()
  await expect(line).toHaveCount(1)
  await expect(line).toHaveCSS('stroke', green)
  await page.getByRole('group', { name: 'Workshops' }).getByRole('button', { name: 'None' }).click()
  await expect(chart).toHaveText('Closed each dayNo data to show.')
})

test('filters a chart from a bar list, with a target a finger can hit, and text on the edge of the page', async ({ page }) => {
  const list = page.getByRole('list', { name: 'By workshop' })
  const south = list.getByRole('button', { name: 'South 20' })
  await south.focus()
  await page.keyboard.press('Enter')
  await expect(south).toHaveAttribute('aria-pressed', 'true')
  await expect(south).toBeFocused()
  await expect(south).toHaveCSS('outline-style', 'solid')
  await expect(figure(page, 'Closed each day').locator('.recharts-line-curve')).toHaveCount(1)
  await expect(list.getByRole('button', { name: 'Annex No data' }).locator('.fg-bar-list__bar')).toHaveCount(0)
  for (const row of await list.getByRole('button').all()) expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(24)
  const [text, strip] = [(await south.locator('.fg-bar-list__label').boundingBox())!, (await page.locator('.fg-coverage-strip').boundingBox())!]
  expect(Math.abs(text.x - strip.x)).toBeLessThanOrEqual(0.5)
  // In forced colours the selected row still shows where focus is.
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(south).toHaveCSS('outline-style', 'solid')
  await south.evaluate((row: HTMLElement) => row.blur())
  await expect(south).toHaveCSS('outline-style', 'none')
})

test('swaps the plot for its data in the same place, and explains itself on a press', async ({ page }) => {
  const chart = figure(page, 'Closed each day')
  const height = (await chart.boundingBox())!.height
  const toggle = chart.getByRole('button', { name: 'View data' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(chart.getByRole('row', { name: '4 March 0 5' })).toBeVisible()
  await expect(chart.locator('.recharts-surface')).toHaveCount(0)
  // In forced colours the button still shows that it is on.
  await page.emulateMedia({ forcedColors: 'active' })
  const highlight = await page.evaluate(() => {
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'color: Highlight' }))
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  })
  await expect(toggle).toHaveCSS('background-color', highlight)
  await page.emulateMedia({ forcedColors: 'none' })
  expect(Math.abs((await chart.boundingBox())!.height - height)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Enter')
  await expect(plot(page, 'Closed each day')).toBeVisible()
  const about = chart.getByRole('button', { name: 'About Closed each day' })
  await about.click()
  await expect(page.getByRole('dialog', { name: 'About Closed each day' })).toHaveText('A request counts on the day its last item came back.')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(about).toBeFocused()
})

test('marks the latest value of each line, and a value no line reaches, each series with its own shape', async ({ page }) => {
  const marks = figure(page, 'Closed each day').locator('.recharts-surface .fg-chart__mark')
  await expect(marks).toHaveCount(2)
  const [round, square] = await marks.evaluateAll(paths => paths.map(path => path.getAttribute('d')!))
  expect(round).toMatch(/a3 3/)
  expect(square).toMatch(/h6v6h-6Z$/)
  const lines = figure(page, 'Closed vs prior 7 days').locator('.recharts-line-curve')
  // The quiet line is drawn first, so the one it is compared with stays on top, and it is still visible on the card.
  await expect(lines).toHaveCount(2)
  await expect(lines.first().locator('xpath=ancestor-or-self::*[contains(@class, "fg-chart__series-quiet")]')).not.toHaveCount(0)
  const accent = await figure(page, 'Closed each day').locator('.recharts-line-curve').first().evaluate(line => getComputedStyle(line).stroke)
  await expect(lines.nth(1)).toHaveCSS('stroke', accent)
  await expect(lines.first()).not.toHaveCSS('stroke', accent)
})

test('names a lone period once under the axis', async ({ page }) => {
  await expect(figure(page, 'Requests each week').locator('.recharts-cartesian-axis-tick-label', { hasText: 'Week' })).toHaveText(['Week 9'])
})

test('gets past the header, and keeps every page of it within reach', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  const nav = page.getByRole('navigation', { name: 'Primary' })
  await expect(nav).toHaveAttribute('data-clipped', 'right')
  await nav.getByRole('link', { name: 'Equipment' }).focus()
  // From the keyboard, because a strip that moves under a pointer would lose the click.
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(nav.getByRole('link', { name: 'Equipment' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'Skip to content' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
})
