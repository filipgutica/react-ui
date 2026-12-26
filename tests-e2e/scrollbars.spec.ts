import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

// Headless Chromium hides scrollbars unless it is told not to. With them it draws classic ones that take space, as Windows does.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })
test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'Classic scrollbars show in desktop Chromium only')

const DOCS = 'http://127.0.0.1:5186/'
const size = (locator: Locator) => locator.evaluate(element => (element as HTMLElement).offsetWidth - element.clientWidth)
const colour = (locator: Locator) => locator.evaluate(element => getComputedStyle(element).scrollbarColor)

test('the docs column has a slim scrollbar in the theme\'s colours', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(DOCS)
  const column = page.locator('.fg-site-rail__nav')
  const plain = await page.evaluate(() => {
    const box = document.createElement('div')
    box.style.cssText = 'width: 100px; height: 100px; overflow-y: scroll'
    document.body.append(box)
    const width = box.offsetWidth - box.clientWidth
    box.remove()
    return width
  })
  expect(plain).toBeGreaterThan(0)
  expect(await size(column)).toBeGreaterThan(0)
  expect(await size(column)).toBeLessThan(plain)
  await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'thin')

  const light = await colour(column)
  expect(light).toMatch(/rgba\(0, 0, 0, 0\)$/)
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark' })
  expect(await colour(column)).not.toBe(light)

  await column.hover()
  await page.mouse.wheel(0, 200)
  await expect.poll(() => column.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
})

test('forced colors keep the system\'s scrollbar colours, and an element without the class keeps its own', async ({ page }) => {
  await page.goto(DOCS)
  // The page's own element takes the class. Its children, and so an app's own scrollers, do not inherit the colour.
  await expect(page.locator('body')).toHaveCSS('scrollbar-width', 'auto')
  await expect(page.locator('body')).toHaveCSS('scrollbar-color', 'auto')
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await colour(page.locator('.fg-site-rail__nav'))).toBe('auto')
})
