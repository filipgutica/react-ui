import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const plot = (page: Page) => page.getByRole('application', { name: 'Minutes of use' })
const status = (page: Page) => page.getByRole('figure', { name: 'Minutes of use' }).getByRole('status')
const open = async (page: Page, example: 'flows' | 'gauges' | 'flow-pair') => {
  await page.goto(`/?example=${example}`)
  await expect(example !== 'gauges' ? plot(page) : page.getByRole('meter').first()).toBeVisible()
}

test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

for (const example of ['flows', 'gauges'] as const) for (const colorScheme of ['light', 'dark'] as const) for (const width of [1280, 320]) {
  test(`${example} fit ${width}px and are accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.setViewportSize({ width, height: 900 })
    await open(page, example)
    // An example has no page title of its own.
    for (const shown of example === 'flows' ? [false, true] : [false]) {
      if (shown) await page.getByRole('button', { name: 'View data' }).click()
      expect((await new AxeBuilder({ page }).disableRules('page-has-heading-one').analyze()).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}

for (const width of [1280, 320]) {
  test(`node labels stay apart and inside the drawing at ${width}px, and keep their value`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page, 'flows')
    const area = (await plot(page).boundingBox())!
    const labels = await page.locator('.fg-flow__label').evaluateAll(all => all.map((label) => {
      const parts = [...label.children].map(part => part.getBoundingClientRect())
      return {
        text: label.textContent!,
        left: Math.min(...parts.map(({ left }) => left)), right: Math.max(...parts.map(({ right }) => right)),
        top: Math.min(...parts.map(({ top }) => top)), bottom: Math.max(...parts.map(({ bottom }) => bottom)),
        cut: [...label.children].slice(1).some(part => part.scrollWidth > part.clientWidth + 1),
      }
    }))
    expect(labels).toHaveLength(15)
    for (const [index, a] of labels.entries()) {
      expect(a.cut, a.text).toBe(false)
      expect(a.left, a.text).toBeGreaterThanOrEqual(area.x - 1)
      expect(a.right, a.text).toBeLessThanOrEqual(area.x + area.width + 1)
      for (const b of labels.slice(index + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top + 1 || b.bottom <= a.top + 1, `${a.text} and ${b.text}`).toBe(true)
    }
  })
}

test('the keyboard follows the flow, brings out its ribbons, and keeps the tooltip in the window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 })
  await open(page, 'flows')
  await page.getByRole('button', { name: 'View data' }).focus()
  await page.keyboard.press('Tab')
  await expect(plot(page)).toBeFocused()
  await expect(plot(page)).toHaveCSS('outline-style', 'solid')
  await expect(status(page)).toHaveText('Workshop North workshop: 12,350,000')
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.fg-flow__link[data-state="on"]')).toHaveCount(9)
  await page.keyboard.press('ArrowRight')
  await expect(status(page)).toHaveText('Annex to Lathe: 900, 2% of Annex')
  await page.keyboard.press('ArrowRight')
  for (let step = 0; step < 8; step += 1) await page.keyboard.press('ArrowDown')
  await expect(status(page)).toHaveText('Tool Chisels: 8,100')
  await expect(page.locator('.fg-flow__tooltip')).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(status(page)).toBeEmpty()
})

test('a thin link and a wide one both take the pointer, and a tap stays until the next one', async ({ page, hasTouch }) => {
  await open(page, 'flows')
  const midway = (label: string) => page.locator('.fg-flow__link', { has: page.locator('.fg-flow__ribbon') }).evaluateAll((links, wanted) => {
    const path = links.find(link => link.getAttribute('data-item') === wanted)!.querySelector<SVGPathElement>('.fg-flow__ribbon')!
    // The drawing is taller than some phones, and a tap outside the window hits nothing.
    path.scrollIntoView({ block: 'center' })
    const box = path.getBoundingClientRect()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }, label)
  // Off the middle: a finger is not exact, and the name of the first node can be over the middle of the wide one.
  for (const [link, off, reads] of [['{"link":["north","tool-0"]}', 50, /^North workshop to Cordless drill .*: 12,350,000, 100% of North workshop$/], ['{"link":["annex","tool-9"]}', 3, 'Annex to Chisels: 8,100, 20% of Annex']] as const) {
    const { x, y } = await midway(link)
    expect(y + off).toBeGreaterThan(0)
    expect(y + off).toBeLessThan(page.viewportSize()!.height)
    if (hasTouch) await page.touchscreen.tap(x, y + off)
    else await page.mouse.move(x, y + off)
    await expect(status(page)).toHaveText(reads)
  }
})

for (const width of [1280, 320]) {
  test(`the tooltip of a node that fills the drawing stays in it at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page, 'flow-pair')
    const area = (await plot(page).boundingBox())!
    await plot(page).focus()
    for (const key of ['ArrowRight', 'ArrowRight']) {
      const box = (await page.locator('.fg-flow__tooltip').boundingBox())!
      expect(box.y).toBeGreaterThanOrEqual(area.y)
      expect(box.y + box.height).toBeLessThanOrEqual(area.y + area.height)
      expect(box.x).toBeGreaterThanOrEqual(area.x - 1)
      expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 1)
      await page.keyboard.press(key)
    }
  })
}

test('the number of a gauge stays between the ends of its arc or under it, on one line, at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await open(page, 'gauges')
  for (const gauge of await page.locator('.fg-gauge').all()) {
    const { arc, text, lines } = await gauge.evaluate((root) => {
      const range = document.createRange()
      range.selectNodeContents(root.querySelector('.fg-gauge__value')!)
      const [arc, text] = [root.querySelector('.fg-gauge__plot')!, range].map(part => part.getBoundingClientRect())
      return { arc: arc!.toJSON() as DOMRect, text: text!.toJSON() as DOMRect, lines: range.getClientRects().length }
    })
    const name = await gauge.textContent() ?? ''
    expect(lines, name).toBe(1)
    // The arc's line takes 11.5% of the width on each side.
    expect(text.width <= arc.width * 0.77 || text.top >= arc.bottom - 1, name).toBe(true)
  }
})

test('View data has every value, and the page does not move', async ({ page }) => {
  await open(page, 'flows')
  const figure = page.getByRole('figure', { name: 'Minutes of use' })
  const height = (await figure.boundingBox())!.height
  await page.getByRole('button', { name: 'View data' }).click()
  await expect(page.getByRole('row', { name: /^Shed Cordless drill .* no data$/ })).toBeAttached()
  await expect(page.getByRole('row', { name: 'Shed Bandsaw 0' })).toBeAttached()
  await expect(page.getByRole('row', { name: 'Shed All 0 partial' })).toBeAttached()
  expect(Math.abs((await figure.boundingBox())!.height - height)).toBeLessThanOrEqual(1)
})

test('nothing in either part moves by itself or on hover', async ({ page }) => {
  for (const example of ['flows', 'gauges'] as const) {
    await open(page, example)
    const moving = await page.locator('.fg-flow, .fg-gauge').evaluateAll(roots => roots.flatMap(root => [root, ...root.querySelectorAll('*')]).filter((element) => {
      const { animationName, transitionDuration } = getComputedStyle(element)
      return animationName !== 'none' || transitionDuration.split(', ').some(time => time !== '0s')
    }).length)
    expect(moving).toBe(0)
  }
})

test.describe('forced colours', () => {
  // On the group, because a skip inside a test still runs the check after it, on a page that never opened.
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium emulates forced colors')

  test('a zero has one mark, no data has none, and both parts keep a colour', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page, 'gauges')
    // The gap after the dash is longer than the arc. A shorter one starts a second dot at the far end.
    const [dash, gap] = (await page.getByRole('meter', { name: 'Late loans' }).locator('.fg-gauge__fill').getAttribute('stroke-dasharray'))!.split(' ').map(Number)
    expect([dash, gap! > 100]).toEqual([0, true])
    await expect(page.getByRole('img', { name: 'Battery: no data' }).locator('.fg-gauge__fill')).toHaveCount(0)
    const [fill, track] = await Promise.all(['fill', 'track'].map(part => page.getByRole('meter', { name: 'Shelf space' }).locator(`.fg-gauge__${part}`).evaluate(path => getComputedStyle(path).stroke)))
    expect(fill).not.toBe(track)
  })

  test('draws every link in the system colours', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page, 'flows')
    const colours = await page.locator('.fg-flow__link').evaluateAll(links => links.map((link) => {
      const { fill, stroke } = getComputedStyle(link.querySelector('.fg-flow__ribbon')!)
      return link.hasAttribute('data-thin') ? stroke : fill
    }))
    expect(colours).toHaveLength(21)
    expect(new Set(colours).size).toBe(1)
  })

  test('outlines the node that is read out', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await open(page, 'flow-pair')
    await plot(page).focus()
    const { fill, stroke, highlight } = await page.locator('.fg-flow__node[data-active] .fg-flow__bar').evaluate((bar) => {
      const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'color: Highlight' }))
      const highlight = getComputedStyle(probe).color
      probe.remove()
      const { fill, stroke } = getComputedStyle(bar)
      return { fill, stroke, highlight }
    })
    expect(stroke).toBe(highlight)
    expect(stroke).not.toBe(fill)
  })
})
