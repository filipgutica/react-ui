// The dashboard fixture at desktop, phone, and reflow widths. Set DASHBOARD_SHOTS to a folder to save
// comparison screenshots there: run it on the base commit, then on the change.
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const url = '/?example=dashboard'
const shots = process.env.DASHBOARD_SHOTS
// 640px is a 1280px window at 200% zoom, and 320px is the same window at 400%.
const widths = [1280, 640, 390, 320]

const shoot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: true })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the dashboard fits every width and is accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width)
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width}px`).toEqual([])
      await shoot(page, `${colorScheme}-${width}`)
    }
  })
}

/** Where the first drawn letter of an element starts, and where its last one ends. */
const textEdges = (page: Page, selector: string) => page.locator(selector).first().evaluate((element) => {
  const range = document.createRange()
  range.selectNodeContents(element)
  const { left, right } = range.getBoundingClientRect()
  return { left, right }
})

test('the parts of the dashboard start and end on one text edge', async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(url)
    const edge = (await textEdges(page, '.dashboard h1')).left
    const tab = (await page.getByRole('tab', { selected: true }).boundingBox())!.x
    const name = (await textEdges(page, '.dashboard tbody th')).left
    const actions = (await page.getByRole('button', { name: 'New request' }).boundingBox())!.x
    for (const [part, x] of Object.entries({ tab, name, actions })) expect(Math.abs(x - edge), `${part} at ${width}px`).toBeLessThanOrEqual(0.5)
    if (width < 1280) continue
    const header = await page.locator('.dashboard-page > header').boundingBox()
    expect(Math.abs((await textEdges(page, '.dashboard thead th:last-child')).right - header!.x - header!.width)).toBeLessThanOrEqual(0.5)
  }
})

test('a table row is one target when its name is a link, and its other links stay their own', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  const row = (name: string) => page.getByRole('row', { name })
  // Forced, because the link covers the cell on purpose.
  await row('North').getByRole('cell').last().click({ force: true })
  await expect(page).toHaveURL(/#\/workshops\/0$/)
  await row('North').getByRole('link', { name: 'Ana' }).click()
  await expect(page).toHaveURL(/#\/people\/Ana$/)
  if (isMobile) return
  await row('North').hover()
  await expect(row('North')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await row('Shared').hover()
  await expect(row('Shared')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})

test('a labelled table stacks in a narrow place, and keeps its structure for a screen reader', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto(url)
  const table = page.getByRole('table', { name: '' })
  await expect(table.getByRole('row')).toHaveCount(4)
  await expect(table.getByRole('columnheader')).toHaveText(['Workshop', 'Lead', 'Room', 'Open'])
  // The room of the second workshop is empty: out of view, and still a cell.
  const cells = table.getByRole('row', { name: 'South' }).getByRole('cell')
  await expect(cells).toHaveText(['Led by Ben', '', '7'])
  expect((await cells.nth(1).boundingBox())!.height).toBeLessThanOrEqual(1)
  const [lead, open] = [(await cells.nth(0).boundingBox())!, (await cells.nth(2).boundingBox())!]
  expect(open.y).toBeGreaterThan(lead.y)
  expect(await cells.nth(0).evaluate(cell => getComputedStyle(cell, '::before').content)).toContain('Lead')
  // One line under the row, and none under each value.
  expect(await cells.evaluateAll(all => all.map(cell => getComputedStyle(cell).backgroundImage))).toEqual(['none', 'none', 'none'])
  // Text and a link in one value stay on one line, after the column's name.
  const link = (await cells.nth(0).getByRole('link').boundingBox())!
  expect(link.x).toBeGreaterThan((await textEdges(page, 'tbody td')).left)
  expect(link.y + link.height).toBeLessThanOrEqual(lead.y + lead.height)
  // A number starts where the other values start.
  const starts = await cells.evaluateAll(all => [all[0], all[2]].map(cell => {
    const range = document.createRange()
    range.selectNodeContents(cell!)
    return range.getBoundingClientRect().left
  }))
  expect(Math.abs(starts[0]! - starts[1]!)).toBeLessThanOrEqual(1)
})

test('the dashboard marks its current page and its selected row in forced colors', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors')
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  await expect(page.getByRole('link', { name: 'Overview' })).toHaveCSS('border-inline-start-width', '2px')
  await expect(page.getByRole('rowheader', { name: 'South workshop' })).toHaveCSS('border-inline-start-width', '2px')
  await shoot(page, 'forced-1280')
})
