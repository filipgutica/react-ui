import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const open = async (page: Page, query = '', { width = 1280, height = 800 } = {}) => {
  await page.setViewportSize({ width, height })
  await page.goto(`/?example=data-table${query}`)
}
const box = async (locator: Locator) => (await locator.boundingBox())!
const region = (page: Page) => page.getByRole('region', { name: 'Bookings' })
const scrollTo = (page: Page, top: number) => region(page).evaluate((element, to) => { element.scrollTop = to }, top)
const scrolls = (locator: Locator) => locator.evaluate(element => element.scrollHeight > element.clientHeight)
/** What is drawn at the middle of a header cell or group heading. */
const isOnTop = (locator: Locator) => locator.evaluate((element) => {
  const { x, y, width, height } = element.getBoundingClientRect()
  return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
})

test.afterEach(async ({ page }) => {
  if (page.url() === 'about:blank') return
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

for (const place of ['', '&card']) {
  test(`keeps the header and the group heading in view on a ${place ? 'card' : 'page'}, on its fill`, async ({ page }) => {
    await open(page, place)
    const header = page.getByRole('columnheader', { name: 'Guest' })
    const heading = page.getByRole('rowheader', { name: 'Tuesday, March 3' })
    const { y, height } = await box(header)
    await scrollTo(page, 800)
    expect((await box(header)).y).toBeCloseTo(y, 0)
    expect((await box(heading)).y).toBeCloseTo(y + height, 0)
    for (const part of [header, heading]) expect(await isOnTop(part)).toBe(true)
    const fill = await page.locator(place ? '.fg-card' : 'body').evaluate(element => getComputedStyle(element).backgroundColor)
    await expect(header).toHaveCSS('background-color', fill)
    // A band of its own, which is not see-through.
    expect(await heading.evaluate(element => getComputedStyle(element).backgroundColor)).toMatch(/^rgb\(/)
    await expect(heading).not.toHaveCSS('background-color', fill)

    await page.getByRole('button', { name: 'Day' }).click()
    await expect.poll(() => region(page).evaluate(element => element.scrollTop)).toBe(0)
    await expect(page.locator('tbody').first().getByRole('rowheader').first()).toHaveText('Thursday, March 5')
  })
}

for (const [cover, offset] of [['header', 4], ['group heading', 40]] as const) {
  test(`scrolls a focused row out from under the ${cover}`, async ({ page }) => {
    await open(page)
    const rows = page.locator('.fg-data-table__row')
    const hidden = rows.nth(5)
    // The row starts this far below the top of the box, where a part that stays covers its button.
    await scrollTo(page, (await box(hidden)).y - (await box(region(page))).y - offset)
    await rows.nth(6).getByRole('button').first().evaluate(element => (element as HTMLElement).focus({ preventScroll: true }))
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(hidden.getByRole('button').first()).toBeFocused()
    const heading = await box(page.getByRole('rowheader', { name: 'Monday, March 2' }))
    expect((await box(hidden)).y).toBeGreaterThanOrEqual(heading.y + heading.height - 1)
  })
}

test('opens a row from anywhere on it, and leaves its other controls their own press', async ({ page }) => {
  await open(page)
  const row = page.locator('.fg-data-table__row').nth(2)
  const status = page.locator('#last')
  // Forced, because the row's button covers the cell on purpose.
  await row.getByRole('cell').first().click({ force: true })
  await expect(status).toHaveText('open b2')
  await expect(row).toHaveAttribute('aria-selected', 'true')
  await expect(row.getByRole('button').first()).toHaveAttribute('aria-current', 'true')

  const next = page.locator('.fg-data-table__row').nth(3)
  await next.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Move' }).click()
  await expect(status).toHaveText('move b3')
  await expect(next).not.toHaveAttribute('aria-selected')

  // One Tab stop opens the row, and one is its menu.
  await row.getByRole('button').first().focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(next.getByRole('button').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('open b3')
})

test('scrolls the rows in place only with room, and the page otherwise', async ({ page }) => {
  const main = page.locator('.table-page')
  const cases = [
    { name: 'room', query: '', rows: true, page: false },
    { name: 'less than 20rem', query: '&above=460', rows: false, page: true },
    { name: 'tablet', query: '', size: { width: 800 }, rows: false, page: true },
    { name: 'phone on its side', query: '', size: { width: 844, height: 390 }, rows: false, page: true },
    { name: 'few rows', query: '&rows=3', rows: false, page: false },
  ]
  for (const { name, query, size, ...expected } of cases) {
    await open(page, query, size)
    expect({ rows: await scrolls(region(page)), page: await scrolls(main) }, name).toEqual(expected)
  }
  const last = await box(page.locator('.fg-data-table__row').last())
  const table = await box(region(page))
  expect(table.y + table.height).toBeCloseTo(last.y + last.height, 0)
})

for (const [name, query, size] of [['a phone', '', { width: 390, height: 844 }], ['a phone on its side', '', { width: 844, height: 390 }], ['less than 20rem', '&above=460', {}]] as const) {
  test(`reaches the last row on a card with ${name}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'A mobile browser has no mouse wheel')
    await open(page, `&card${query}`, size)
    const last = page.locator('.fg-data-table__row').last().getByRole('rowheader')
    const { x, y } = await box(page.locator('.fg-data-table__row').first())
    await page.mouse.move(x + 40, y + 10)
    // By wheel, because a script can also scroll a box that cuts its content off.
    await expect(async () => {
      await page.mouse.wheel(0, 2000)
      await expect(last).toBeInViewport({ ratio: 0.99, timeout: 200 })
    }).toPass({ timeout: 5000 })
  })
}

test('keeps the pages under the rows, in view with room and after the last row without', async ({ page }) => {
  await open(page, '&list=pages')
  const next = page.getByRole('button', { name: 'Next' })
  const footer = page.locator('.fg-data-table__footer')
  expect({ rows: await scrolls(region(page)), page: await scrolls(page.locator('.table-page')) }).toEqual({ rows: true, page: false })
  await expect(next).toBeInViewport({ ratio: 1 })
  await scrollTo(page, 800)
  await next.click()
  await expect(footer.getByRole('status')).toHaveText('26 to 50 of 60')
  await expect.poll(() => region(page).evaluate(element => element.scrollTop)).toBe(0)
  await page.getByRole('searchbox').fill('ana 9')
  await expect(footer.getByRole('status')).toHaveText('1 to 3 of 3')
  for (const [query, size] of [['&above=460', {}], ['', { width: 390, height: 844 }]] as const) {
    await open(page, `&list=pages${query}`, size)
    const last = await box(page.locator('.fg-data-table__row').last())
    expect((await box(footer)).y).toBeGreaterThanOrEqual(last.y + last.height - 1)
  }
})

test('loads more from the keyboard, and keeps the place, the focus, and the rows after an error', async ({ page }) => {
  await open(page, '&list=parts', { height: 560 })
  const status = page.locator('.fg-data-table__footer').getByRole('status')
  const rows = page.locator('.fg-data-table__row')
  await expect(status).toHaveText('15 of 60')
  await scrollTo(page, 80)
  await page.getByRole('button', { name: 'Load more' }).focus()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('The next bookings did not load.15 of 60')
  await expect(rows).toHaveCount(15)
  await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('30 of 60')
  await expect(page.getByRole('button', { name: 'Load more' })).toBeFocused()
  expect(await region(page).evaluate(element => element.scrollTop)).toBe(80)
  for (const count of [45, 60]) {
    await page.keyboard.press('Enter')
    await expect(status).toHaveText(`${count} of 60`)
  }
  await expect(status).toBeFocused()
})

test('loads the next part as the reader comes near the end, and stops at an error', async ({ page }) => {
  await open(page, '&list=scroll')
  const status = page.locator('.fg-data-table__footer').getByRole('status')
  await expect(status).toHaveText('The next bookings did not load.15 of 60')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(status).toHaveText('30 of 60')
  // The end is out of reach, so nothing loads yet.
  await page.waitForTimeout(400)
  await expect(status).toHaveText('30 of 60')
  await scrollTo(page, 9999)
  await expect(status).toHaveText('45 of 60')
  await scrollTo(page, 9999)
  await expect(status).toHaveText('60 of 60')
})

test('stacks the rows in a narrow place, with a list of the sorts and each menu on the line of its name', async ({ page }) => {
  await open(page, '', { width: 390, height: 844 })
  await expect(page.getByRole('columnheader')).toHaveText(['Guest', 'Day', 'Room', 'Seats', 'Actions'])
  await expect(page.getByRole('button', { name: 'Guest' })).toHaveCount(0)
  expect(await region(page).evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0)
  const row = page.locator('.fg-data-table__row').first()
  const [name, menu, day] = [await box(row.getByRole('rowheader')), await box(row.getByRole('button', { name: 'More actions' })), await box(row.getByRole('cell').first())]
  expect(Math.abs(menu.y + menu.height / 2 - (name.y + name.height / 2))).toBeLessThanOrEqual(1)
  expect(menu.x).toBeGreaterThan(300)
  expect(day.y).toBeGreaterThanOrEqual(name.y + name.height - 1)
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('Seats, descending')
  await expect(row.getByRole('cell').nth(2)).toHaveText('29')
  // The menu is over the button that covers the row.
  await row.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Copy' }).click()
  await expect(page.locator('#last')).toHaveText(/^copy /)
})

test('keeps the focus in the table when a control that sorts makes way for the other kind', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Guest' }).focus()
  await page.setViewportSize({ width: 390, height: 844 })
  const list = page.getByRole('combobox', { name: 'Sort by' })
  await expect(list).toBeVisible()
  await expect(region(page)).toBeFocused()
  await list.focus()
  await page.setViewportSize({ width: 1280, height: 844 })
  await expect(list).toHaveCount(0)
  await expect(region(page)).toBeFocused()
})

test('loads on scroll after other rows took the place of as many', async ({ page }) => {
  await open(page, '&list=scroll')
  await page.getByRole('button', { name: 'Try again' }).click()
  const status = page.locator('.fg-data-table__footer').getByRole('status')
  await expect(status).toHaveText('30 of 60')
  await page.getByRole('button', { name: 'Guest' }).click()
  await expect(page.locator('.fg-data-table__row').first()).toContainText('Hugo')
  await scrollTo(page, 9999)
  await expect(status).toHaveText('45 of 60')
})

test('centres each menu under Actions, in a column as wide as that name', async ({ page }) => {
  await open(page)
  const name = await box(page.getByRole('columnheader', { name: 'Actions' }))
  const menu = await box(page.getByRole('button', { name: 'More actions for b0' }))
  expect(name.width).toBeLessThan(70)
  expect(menu.x + menu.width / 2).toBeCloseTo(name.x + name.width / 2, 0)
})

test('lines each name up with its values, and moves no column on a sort', async ({ page }) => {
  await open(page)
  const edges = (locator: Locator) => locator.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!)
    const { left, right } = range.getBoundingClientRect()
    return { left, right }
  })
  const row = page.locator('.fg-data-table__row').first()
  const title = await edges(page.getByRole('heading', { level: 1 }))
  const guest = await edges(page.getByRole('columnheader', { name: 'Guest' }))
  expect(guest.left).toBeCloseTo(title.left, 0)
  expect((await edges(row.getByRole('rowheader'))).left).toBeCloseTo(title.left, 0)
  const seats = page.getByRole('columnheader', { name: 'Seats' })
  expect((await edges(seats)).right).toBeCloseTo((await edges(row.getByRole('cell').nth(2))).right, 0)
  const before = await box(seats)
  await seats.getByRole('button').click()
  await expect(seats).toHaveAttribute('aria-sort', 'ascending')
  expect(await box(seats)).toEqual(before)
})

test('shows on touch that a column sorts', async ({ page, isMobile }) => {
  await open(page)
  await expect(page.getByRole('columnheader', { name: 'Guest' }).locator('svg')).toHaveCSS('opacity', isMobile ? '0.6' : '0')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations in ${colorScheme}, at any width`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    // 640px is a 1280px window at 200% zoom.
    for (const [query, width] of [['', 1280], ['&card', 1280], ['&rows=0', 1280], ['&list=pages', 1280], ['&list=parts', 1280], ['', 640], ['', 320], ['&list=pages', 320]] as const) {
      await open(page, query, { width })
      if (width === 1280 && !query.includes('rows')) await scrollTo(page, 800)
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${query} ${width}px`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width)
    }
  })
}
