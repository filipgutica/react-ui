import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { CDPSession, Locator, Page } from '@playwright/test'

type Point = readonly [x: number, y: number]

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: title }) })
const done = (page: Page, title: string) => page.getByRole('checkbox', { name: title })
const offset = (locator: Locator) => locator.evaluate(element => element.querySelector('.fg-task-row__body')!.getBoundingClientRect().left - element.getBoundingClientRect().left)

test.beforeEach(async ({ page }) => {
  await page.goto('/?example=task-actions')
})
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

test('a right click opens the same menu, whole, and its release chooses nothing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no right button')
  await page.getByText('Call the plumber').click({ button: 'right' })
  const menu = page.getByRole('menu')
  await expect(menu.getByRole('menuitem')).toHaveText(['Edit', 'Complete', 'Archive'])
  // The item under this point is on top, so no ancestor clips the menu.
  const last = menu.getByRole('menuitem', { name: 'Archive' })
  expect(await last.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
  })).toBe(true)
  await last.hover()
  await page.mouse.down({ button: 'right' })
  await page.mouse.up({ button: 'right' })
  await expect(menu).toBeVisible()
  await last.click()
  await expect(row(page, 'Call the plumber')).toHaveCount(0)
  await expect(page.getByText('Archived Call the plumber').last()).toBeVisible()
})

test('selected text keeps the browser menu', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no right button')
  const title = page.getByText('Call the plumber')
  await title.evaluate(element => window.getSelection()!.selectAllChildren(element))
  await title.click({ button: 'right' })
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.evaluate(() => window.getSelection()!.removeAllRanges())
  await title.click({ button: 'right' })
  await expect(page.getByRole('menu')).toBeVisible()
})

test('Shift+F10 opens the menu, and Escape gives focus to its button', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no function keys')
  await done(page, 'Call the plumber').focus()
  await page.keyboard.press('Shift+F10')
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'More actions for Call the plumber' })).toBeFocused()
})

test.describe('touch', () => {
  // Only Chromium takes real touches from a test, so these cover the browser's own scrolling and cancelling.
  test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || !isMobile, 'Needs real touches')

  let cdp: CDPSession
  test.beforeEach(async ({ page }) => { cdp = await page.context().newCDPSession(page) })

  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', points: readonly Point[] = []) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  /** Moves one finger through the points in small steps. It stays down unless `release` is set. */
  const drag = async ([first, ...rest]: readonly [Point, ...Point[]], release = true) => {
    await send('touchStart', [first])
    let from = first
    for (const to of rest) {
      for (let step = 1; step <= 8; step += 1) await send('touchMove', [[from[0] + (to[0] - from[0]) * step / 8, from[1] + (to[1] - from[1]) * step / 8]])
      from = to
    }
    if (release) await send('touchEnd')
  }
  const middle = async (locator: Locator) => {
    const { y, height } = (await locator.boundingBox())!
    return y + height / 2
  }

  test('a full right swipe completes once, and undo restores it', async ({ page }) => {
    const y = await middle(row(page, 'Water the plants'))
    // It starts on the check, so a click that got through would untick the task again.
    const check = (await done(page, 'Water the plants').boundingBox())!
    await drag([[check.x + check.width / 2, y], [check.x + check.width / 2 + 135, y]])
    await expect(done(page, 'Water the plants')).toBeChecked()
    await expect(page.getByRole('status').last()).toHaveText('Completed Water the plants')
    // The swipe did not also press the title.
    await expect(page.getByText('Editing')).toHaveCount(0)
    await expect.poll(() => row(page, 'Water the plants').getAttribute('data-swipe')).toBeNull()
    await page.getByRole('button', { name: 'Undo' }).tap()
    await expect(done(page, 'Water the plants')).not.toBeChecked()
    // The next tap works.
    await page.getByRole('button', { name: 'Edit Water the plants' }).tap()
    await expect(page.getByText('Editing Water the plants')).toBeVisible()
  })

  test('a short, reversed, vertical, diagonal, edge, or cancelled swipe does nothing', async ({ page }) => {
    const target = row(page, 'Water the plants')
    const y = await middle(target)
    const width = page.viewportSize()!.width
    const still = async (name: string) => {
      await expect.poll(() => target.getAttribute('data-swipe'), name).toBeNull()
      await expect(done(page, 'Water the plants'), name).not.toBeChecked()
      await expect(page.getByRole('menu'), name).toHaveCount(0)
      await expect(page.getByText('Editing'), name).toHaveCount(0)
    }
    await drag([[80, y], [190, y]])
    await still('short')
    await drag([[80, y], [330, y], [120, y]])
    await still('reversed')
    await drag([[80, y], [84, y + 200]])
    await still('vertical')
    await drag([[80, y], [300, y + 200]])
    await still('diagonal')
    await drag([[22, y], [330, y]])
    await still('left edge')
    await drag([[width - 22, y], [60, y]])
    await still('right edge')
    await drag([[80, y], [330, y]], false)
    await send('touchCancel')
    await still('cancelled')
    await drag([[80, y], [330, y]], false)
    await send('touchStart', [[330, y], [200, y]])
    await send('touchEnd')
    await still('second finger')
  })

  test('a second tap on a menu button closes its menu', async ({ page }) => {
    const button = page.getByRole('button', { name: 'More actions for Water the plants' })
    await button.tap()
    await expect(page.getByRole('menu')).toBeVisible()
    await button.tap()
    await page.waitForTimeout(300)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button).toBeFocused()
    // A keyboard still opens and cancels it after a touch.
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test('a second finger anywhere on the page cancels, and the next tap works', async ({ page }) => {
    const target = row(page, 'Water the plants')
    const y = await middle(target)
    const other = await middle(row(page, 'Call the plumber'))
    const viewport = page.viewportSize()!
    for (const [name, second] of [['another row', [120, other]], ['outside the list', [200, viewport.height - 40]]] as const) {
      await drag([[80, y], [230, y]], false)
      await send('touchStart', [[230, y], second])
      // Both keep moving, as a hand does.
      await send('touchMove', [[300, y], [second[0] + 140, second[1]]])
      await send('touchEnd', [[300, y]])
      await send('touchEnd')
      await expect.poll(() => target.getAttribute('data-swipe'), name).toBeNull()
      await expect(page.getByRole('checkbox', { checked: true }), name).toHaveCount(1)
      await expect(page.getByText('Editing'), name).toHaveCount(0)

      // Both land before either moves.
      await send('touchStart', [[80, y]])
      await send('touchStart', [[80, y], second])
      for (let x = 20; x <= 160; x += 20) await send('touchMove', [[80 + x, y], [second[0] + x, second[1]]])
      await send('touchEnd')
      await expect(page.getByRole('checkbox', { checked: true }), name).toHaveCount(1)

      // Held still for a long press.
      await send('touchStart', [[80, y]])
      await send('touchStart', [[80, y], second])
      await page.waitForTimeout(700)
      await send('touchEnd')
      await expect(page.getByRole('menu'), name).toHaveCount(0)
    }
    await page.getByRole('button', { name: 'Edit Water the plants' }).tap()
    await expect(page.getByText('Editing Water the plants')).toBeVisible()
    await drag([[80, y], [230, y]])
    await expect(done(page, 'Water the plants')).toBeChecked()
  })

  test('a left swipe only reveals Archive, and a tap runs it', async ({ page }) => {
    const target = row(page, 'Call the plumber')
    const rest = await offset(target)
    const y = await middle(target)
    await expect(page.getByRole('button', { name: 'Archive Call the plumber' })).toHaveCount(0)
    // It starts on the menu button, where a thumb lands, and does not open the menu.
    const menu = (await page.getByRole('button', { name: 'More actions for Call the plumber' }).boundingBox())!
    await drag([[menu.x + 10, y], [40, y]])
    await expect(page.getByRole('menu')).toHaveCount(0)
    const archive = page.getByRole('button', { name: 'Archive Call the plumber' })
    await expect(archive).toBeInViewport({ ratio: 1 })
    expect((await archive.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await offset(target)).toBeLessThan(rest)
    const { violations } = await new AxeBuilder({ page }).include('.fg-task-list').analyze()
    expect(violations.map(({ id }) => id)).toEqual([])
    await archive.tap()
    await expect(target).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).tap()
    await expect(target).toHaveCount(1)
    // A task that was done before Archive comes back done.
    const book = row(page, 'Return the library books')
    const bookY = await middle(book)
    await drag([[340, bookY], [200, bookY]])
    await page.getByRole('button', { name: 'Archive Return the library books' }).tap()
    await expect(book).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).tap()
    await expect(done(page, 'Return the library books')).toBeChecked()
  })

  test('an open row closes on a right swipe, a tap, or a swipe on another row, and runs nothing', async ({ page }) => {
    const target = row(page, 'Call the plumber')
    const y = await middle(target)
    const archive = page.getByRole('button', { name: 'Archive Call the plumber' })
    const reveal = async () => {
      await drag([[340, y], [200, y]])
      await expect(archive).toBeInViewport({ ratio: 1 })
    }
    await reveal()
    await drag([[60, y], [340, y]])
    await expect(archive).toHaveCount(0)
    await reveal()
    await page.touchscreen.tap(120, y)
    await expect(archive).toHaveCount(0)
    await reveal()
    const other = await middle(row(page, 'Water the plants'))
    await drag([[340, other], [200, other]])
    await expect(archive).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Archive Water the plants' })).toBeInViewport({ ratio: 1 })
    await expect(done(page, 'Call the plumber')).not.toBeChecked()
    await expect(page.getByText('Editing')).toHaveCount(0)
    // The menu opens in place from an open row.
    await page.getByRole('button', { name: 'More actions for Water the plants' }).tap()
    const items = page.getByRole('menuitem')
    await expect(items).toHaveCount(3)
    for (const item of await items.all()) await expect(item).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Archive Water the plants' })).toHaveCount(0)
  })

  test('a long press opens the menu, which stays after the finger lifts', async ({ page }) => {
    const y = await middle(row(page, 'Water the plants'))
    // On the check: lifting must not tick it.
    await send('touchStart', [[40, y]])
    await expect(page.getByRole('menu')).toBeVisible()
    await send('touchEnd')
    await page.waitForTimeout(400)
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(done(page, 'Water the plants')).not.toBeChecked()
    await page.getByRole('menuitem', { name: 'Complete' }).tap()
    await expect(done(page, 'Water the plants')).toBeChecked()
  })
})
