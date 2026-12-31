import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const figure = (page: Page, name: string) => page.getByRole('figure', { name })
/** The drawing of a chart, which takes focus. */
const plot = (page: Page, name: string) => figure(page, name).locator('.fg-chart__surface').first()

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?example=analytics')
  await expect(plot(page, 'Closed each day')).toBeVisible()
})
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

// One test for each width, because WebKit in CI needs most of the time limit for a few scans.
for (const colorScheme of ['light', 'dark'] as const) for (const width of [1280, 390, 320]) {
  test(`fits ${width}px and is accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })
    // Load again in this theme. On a page that is already open, the links fade to it, and a scan can read a colour halfway.
    await page.reload()
    await expect(plot(page, 'Closed each day')).toBeVisible()
    for (const shown of [false, true]) {
      if (shown) for (const toggle of await page.getByRole('button', { name: 'View data' }).all()) await toggle.click()
      await expect(page.locator('.fg-chart__toggle[aria-pressed="true"]')).toHaveCount(shown ? 4 : 0)
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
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
  await expect(plot(page, 'Requests by workshop')).toHaveAccessibleDescription(/Use the up and down arrow keys/)
  await expect(chart.locator('.fg-chart__ends span', { hasText: 'partial' })).toHaveText(['6 partial'])
  await expect(chart.locator('.fg-chart__ends span', { hasText: 'No data' })).toHaveCount(1)
  const middle = async (selector: string) => { const box = (await chart.locator(selector).first().boundingBox())!; return box.y + box.height / 2 }
  expect(Math.abs(await middle('.fg-chart__bar rect') - await middle('.fg-chart__scale span'))).toBeLessThanOrEqual(1)
  const status = chart.getByRole('status')
  await plot(page, 'Requests by workshop').focus()
  await expect(status).toHaveText('North: Closed 28, Open 9')
  await page.keyboard.press('ArrowDown')
  await expect(status).toHaveText('Tools: Closed 6, Open no data')
  await page.keyboard.press('ArrowDown')
  await expect(status).toHaveText('Annex: Closed no data, Open no data')
  await page.keyboard.press('ArrowUp')
  await expect(status).toHaveText('Tools: Closed 6, Open no data')
})

test('breaks a line at a gap, keeps a filtered line in its colour, and says when nothing is left', async ({ page }) => {
  const chart = figure(page, 'Closed each day')
  const line = chart.locator('.fg-chart__curve')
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
  await expect(figure(page, 'Closed each day').locator('.fg-chart__curve')).toHaveCount(1)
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
  await expect(chart.locator('.fg-chart__surface')).toHaveCount(0)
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
  const marks = figure(page, 'Closed each day').locator('.fg-chart__surface .fg-chart__mark')
  await expect(marks).toHaveCount(2)
  const [round, square] = await marks.evaluateAll(paths => paths.map(path => path.getAttribute('d')!))
  expect(round).toMatch(/a3 3/)
  expect(square).toMatch(/h6v6h-6Z$/)
  const lines = figure(page, 'Closed vs prior 7 days').locator('.fg-chart__curve')
  // One line has a fill in place of an end mark. Two do not.
  await expect(figure(page, 'Closed each day').locator('.fg-chart__area')).toHaveCount(0)
  await expect(figure(page, 'Closed vs prior 7 days').locator('.fg-chart__area')).toHaveCount(1)
  await expect(lines.first()).toHaveCSS('stroke-dasharray', '5px, 4px')
  // The quiet line is drawn first, so the one it is compared with stays on top, and it is still visible on the card.
  await expect(lines).toHaveCount(2)
  await expect(lines.first().locator('xpath=ancestor-or-self::*[contains(@class, "fg-chart__series-quiet")]')).not.toHaveCount(0)
  const accent = await figure(page, 'Closed each day').locator('.fg-chart__curve').first().evaluate(line => getComputedStyle(line).stroke)
  await expect(lines.nth(1)).toHaveCSS('stroke', accent)
  await expect(lines.first()).not.toHaveCSS('stroke', accent)
})

test('draws a measured zero on the baseline and nothing for a gap, and matches bars to their key in forced colours', async ({ page }) => {
  const chart = figure(page, 'Requests each week')
  await expect(chart.locator('.fg-chart__bar rect')).toHaveCount(3)
  const [zero, base] = [(await chart.locator('.fg-chart__zero').boundingBox())!, (await chart.locator('.fg-chart__grid').first().boundingBox())!]
  expect(zero.height).toBeGreaterThanOrEqual(2)
  expect(Math.abs(zero.y + zero.height - base.y)).toBeLessThanOrEqual(1.5)
  await page.emulateMedia({ forcedColors: 'active' })
  const fills = (selector: string) => chart.locator(selector).evaluateAll(marks => marks.map(mark => getComputedStyle(mark).fill))
  const [closed, open] = await fills('.fg-chart__legend .fg-chart__mark')
  expect(closed).not.toBe(open)
  expect(await fills('.fg-chart__bar rect:first-child')).toEqual([closed, open])
})

test('keeps its height when the data of horizontal bars takes the plot\'s place', async ({ page }) => {
  const chart = figure(page, 'Requests by workshop')
  const height = (await chart.boundingBox())!.height
  await chart.getByRole('button', { name: 'View data' }).click()
  await expect(chart.getByRole('table')).toBeVisible()
  expect(Math.abs((await chart.boundingBox())!.height - height)).toBeLessThanOrEqual(1)
})

test('scrolls to the row that the arrow keys reach, and cuts long period labels short', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 240 })
  const chart = figure(page, 'Requests by workshop')
  await plot(page, 'Requests by workshop').focus()
  await chart.locator('.fg-chart__scale').evaluate(rows => window.scrollBy({ top: rows.getBoundingClientRect().top - 200, behavior: 'instant' }))
  await expect(chart.locator('.fg-chart__scale span').last()).not.toBeInViewport()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(chart.locator('.fg-chart__scale span').last()).toBeInViewport({ ratio: 1 })
  await expect(chart.locator('.fg-chart__tooltip')).toBeInViewport({ ratio: 1 })
  const periods = figure(page, 'Closed each day').locator('.fg-chart__periods')
  const widths = await periods.evaluate((axis) => {
    for (const label of axis.children) label.textContent = 'A period with a very long name indeed, longer than half of any plot on this page'
    return [axis.clientWidth, ...[...axis.children].map(label => label.getBoundingClientRect().width)]
  })
  for (const width of widths.slice(1)) expect(width).toBeLessThan(widths[0]! / 2)
})

test('reads the row under the pointer, inside the plot, and keeps the period labels apart', async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const chart = figure(page, 'Closed each day')
    const surface = plot(page, 'Closed each day')
    await surface.scrollIntoViewIfNeeded()
    const box = (await surface.boundingBox())!
    for (const [at, label] of [[1, '1 March'], [box.width / 2, '4 March'], [box.width - 1, '7 March']] as const) {
      await page.mouse.move(box.x + at, box.y + box.height / 2)
      await expect(chart.getByRole('status')).toContainText(`${label}:`)
      const tip = (await chart.locator('.fg-chart__tooltip').boundingBox())!
      expect(tip.x).toBeGreaterThanOrEqual(box.x - 1)
      expect(tip.x + tip.width).toBeLessThanOrEqual(box.x + box.width + 1)
    }
    await page.mouse.move(0, 0)
    await expect(chart.getByRole('status')).toBeEmpty()
    const labels = await chart.locator('.fg-chart__periods span').evaluateAll(spans => spans.filter(span => getComputedStyle(span).visibility === 'visible').map(span => span.getBoundingClientRect()).map(({ left, right }) => [left, right] as const))
    expect(labels.length).toBeGreaterThanOrEqual(2)
    labels.forEach(([left, right], index) => {
      expect(left).toBeGreaterThanOrEqual(index ? labels[index - 1]![1] : box.x - 1)
      expect(right).toBeLessThanOrEqual(box.x + box.width + 1)
    })
  }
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

test('keeps the bars of a small trend apart at any width, and the selected plain option visible in forced colours', async ({ page, browserName }) => {
  const bars = page.locator('.fg-sparkline__bars')
  // The widest count of each density, and a year, in tiles from narrow to wide.
  for (const [density, count] of [[1, 8], [2, 16], [3, 31], [4, 92], [5, 184], [6, 366]] as const) for (const width of [80, 240, 500]) {
    const stroke = await bars.evaluate((path, [density, width]) => {
      path.closest<HTMLElement>('.fg-sparkline')!.style.width = `${width}px`
      path.setAttribute('data-density', String(density))
      return Number.parseFloat(getComputedStyle(path).strokeWidth)
    }, [density, width] as const)
    expect(stroke, `${count} bars in ${width}px`).toBeLessThan(width / count)
  }
  // It keeps a width where nothing else sets one.
  const alone = await bars.evaluate(path => {
    const place = document.body.appendChild(document.createElement('div'))
    place.style.display = 'inline-block'
    const copy = place.appendChild(path.closest('.fg-sparkline')!.cloneNode(true) as HTMLElement)
    copy.style.width = ''
    copy.querySelector('.fg-sparkline__label')?.remove()
    const { width } = copy.getBoundingClientRect()
    place.remove()
    return width
  })
  expect(alone).toBeGreaterThanOrEqual(80)
  test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors')
  await page.emulateMedia({ forcedColors: 'active' })
  const fill = (name: string) => page.getByRole('group', { name: 'Workshops' }).getByRole('button', { name }).evaluate(item => getComputedStyle(item, '::before').backgroundColor)
  const highlight = await page.evaluate(() => { const probe = document.body.appendChild(document.createElement('i')); probe.style.background = 'Highlight'; const { backgroundColor } = getComputedStyle(probe); probe.remove(); return backgroundColor })
  expect(await fill('Both')).toBe(highlight)
  expect(await fill('South')).not.toBe(highlight)
})
