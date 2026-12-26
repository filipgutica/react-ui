import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

// CSS `ease` is cubic-bezier(0.25, 0.1, 0.25, 1), which is 80.24% of the way at half time.
const HALFWAY = 0.8024
const LEAD = 260
const TRAIL = 300

const controls = [
  { control: 'tabs', group: 'Tabs', role: 'tab' },
  { control: 'segmented control', group: 'Segments', role: 'button' },
] as const

declare global {
  // The animations a test holds. A held one that is past its end leaves getAnimations().
  interface Window { glides: number, held: Animation[] }
}

const open = async (page: Page) => {
  // Counts every scripted animation, so "no glide" cannot pass by looking too late.
  await page.addInitScript(() => {
    window.glides = 0
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...args) {
      window.glides += 1
      return animate.apply(this, args)
    }
  })
  await page.goto('/?example=motion')
  await expect(page.getByRole('tablist', { name: 'Tabs', exact: true })).toBeVisible()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
const groupOf = (page: Page, name: string) => page.locator(`[aria-label="${name}"]`)
const itemOf = (group: Locator, role: 'tab' | 'button', name: string) => group.getByRole(role, { name, exact: true })

/** Selects an item and stops its glide at a time, in one task, so no frame passes in between. */
const chooseAndHold = (item: Locator, time: number) => item.evaluate(async (element: HTMLElement, at) => {
  // A tab takes its choice from focus and a segment from a click.
  if (element.role === 'tab' || element.getAttribute('role') === 'tab') element.focus()
  else element.click()
  await new Promise<void>(resolve => queueMicrotask(resolve))
  window.held = element.parentElement!.getAnimations({ subtree: true })
  for (const animation of window.held) {
    animation.pause()
    animation.currentTime = at
  }
}, time)
const holdAt = (page: Page, time: number) => page.evaluate((at) => { for (const animation of window.held) animation.currentTime = at }, time)
const release = (page: Page) => page.evaluate(() => { for (const animation of window.held) animation.finish() })

/** The edges of the fill that shows now, from the group's own left edge. */
const fill = (group: Locator) => group.evaluate((element) => {
  const current = element.querySelector('[aria-selected="true"], [aria-pressed="true"]')!
  const box = current.getBoundingClientRect()
  const layer = getComputedStyle(current, '::before')
  const { left } = element.getBoundingClientRect()
  return { left: box.left + parseFloat(layer.left) - left, right: box.right - parseFloat(layer.right) - left }
})
const place = (item: Locator) => item.evaluate((element) => {
  const { left } = element.parentElement!.getBoundingClientRect()
  const box = element.getBoundingClientRect()
  return { left: box.left - left, right: box.right - left }
})
const between = (from: number, to: number, progress: number) => from + (to - from) * progress
const running = (group: Locator) => group.evaluate(element => element.getAnimations({ subtree: true }).length)
const glides = (page: Page) => page.evaluate(() => window.glides)

for (const { control, group: name, role } of controls) {
  test.describe(control, () => {
    test('glides each edge from the old item to the new one, and the leading edge settles first', async ({ page }) => {
      await open(page)
      const group = groupOf(page, name)
      for (const [from, to] of [['Up', 'Notification settings'], ['Notification settings', 'Overview']] as const) {
        const start = await place(itemOf(group, role, from))
        const end = await place(itemOf(group, role, to))
        const [leading, trailing] = end.left > start.left ? ['right', 'left'] as const : ['left', 'right'] as const
        await chooseAndHold(itemOf(group, role, to), 0)
        const first = await fill(group)
        expect(first.left).toBeCloseTo(start.left, 0)
        expect(first.right).toBeCloseTo(start.right, 0)
        await holdAt(page, LEAD / 2)
        expect(Math.abs((await fill(group))[leading] - between(start[leading], end[leading], HALFWAY))).toBeLessThan(1)
        await holdAt(page, TRAIL / 2)
        expect(Math.abs((await fill(group))[trailing] - between(start[trailing], end[trailing], HALFWAY))).toBeLessThan(1)
        await holdAt(page, LEAD)
        expect(Math.abs((await fill(group))[leading] - end[leading])).toBeLessThan(0.1)
        expect(Math.abs((await fill(group))[trailing] - end[trailing])).toBeGreaterThan(0.1)
        await release(page)
        await expect(group).not.toHaveAttribute('data-glide')
        expect(await running(group)).toBe(0)
        const last = await fill(group)
        expect(last.left).toBeCloseTo(end.left, 1)
        expect(last.right).toBeCloseTo(end.right, 1)
      }
    })

    test('goes on from where the fill is when a choice cuts a glide short', async ({ page }) => {
      await open(page)
      const group = groupOf(page, name)
      await chooseAndHold(itemOf(group, role, 'Notification settings'), 80)
      // On to a third item, then straight back to the first.
      for (const next of ['Overview', 'Up']) {
        const cut = await fill(group)
        const rest = await place(itemOf(group, role, next))
        expect(Math.abs(cut.left - rest.left)).toBeGreaterThan(2)
        await chooseAndHold(itemOf(group, role, next), 0)
        const resumed = await fill(group)
        expect(Math.abs(resumed.left - cut.left)).toBeLessThan(1)
        expect(Math.abs(resumed.right - cut.right)).toBeLessThan(1)
        await holdAt(page, 80)
      }
    })

    test('cross-fades the labels over the glide only', async ({ page }) => {
      await open(page)
      const group = groupOf(page, name)
      const fades = () => group.evaluate(element => element.getAnimations({ subtree: true })
        .filter((animation): animation is CSSTransition => animation instanceof CSSTransition && animation.transitionProperty === 'color')
        .map(animation => animation.effect!.getTiming().duration))
      await chooseAndHold(itemOf(group, role, 'All'), 0)
      expect(await fades()).toEqual([LEAD, LEAD])
    })

    test('moves at once under reduced motion, and when it turns on during a glide', async ({ page }) => {
      await open(page)
      const group = groupOf(page, name)
      await chooseAndHold(itemOf(group, role, 'Notification settings'), 60)
      expect(await running(group)).toBeGreaterThan(0)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(() => fill(group)).toEqual(await place(itemOf(group, role, 'Notification settings')))
      const before = await glides(page)
      await chooseAndHold(itemOf(group, role, 'Up'), 0)
      expect(await fill(group)).toEqual(await place(itemOf(group, role, 'Up')))
      expect(await glides(page)).toBe(before)
    })
  })
}

test('nothing glides on load, for a restored choice, on a resize, or when the theme changes', async ({ page }) => {
  await open(page)
  await expect(groupOf(page, 'Restored tabs').getByRole('tab', { name: 'Log' })).toHaveAttribute('aria-selected', 'true')
  await expect(groupOf(page, 'Restored segments').getByRole('button', { name: 'Log' })).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 700, height: 700 })
  const moving = await page.evaluate(async () => {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark'
    return [...document.querySelectorAll('.fg-segmented, .fg-tabs__list')].flatMap(group => group.getAnimations({ subtree: true }))
      .filter(animation => (animation as CSSTransition).transitionProperty !== 'color' || (animation.effect as KeyframeEffect).target!.closest('.fg-segmented')).length
  })
  expect(moving).toBe(0)
  expect(await glides(page)).toBe(0)
})

test('the appearance picker glides to the choice', async ({ page }) => {
  await open(page)
  const picker = groupOf(page, 'Color theme')
  const start = await place(itemOf(picker, 'button', 'System theme'))
  await chooseAndHold(itemOf(picker, 'button', 'Dark theme'), 0)
  expect(await fill(picker)).toEqual({ left: expect.closeTo(start.left, 0), right: expect.closeTo(start.right, 0) })
  expect(await glides(page)).toBe(2)
})

for (const { role, name } of [{ role: 'switch', name: 'Motion switch' }, { role: 'button', name: 'Motion toggle' }] as const) {
  test(`the knob of the ${role} moves over 180ms and turns back from where it is`, async ({ page }) => {
    await open(page)
    const control = page.getByRole(role, { name })
    // The track may be the control's child or the control itself.
    const press = (time: number) => control.evaluate((element: HTMLElement, at) => {
      element.click()
      return new Promise<number[]>(resolve => queueMicrotask(() => {
        const moves = element.getAnimations({ subtree: true }).filter(animation => (animation as CSSTransition).transitionProperty === 'transform')
        window.held = moves
        for (const move of moves) {
          move.pause()
          move.currentTime = at
        }
        resolve(moves.map(move => Number(move.effect!.getTiming().duration)))
      }))
    }, time)
    const knob = () => control.evaluate((element) => {
      const track = element.querySelector('.fg-switch__track')!
      const layer = track.querySelector('.fg-switch__thumb')
      const { transform } = layer ? getComputedStyle(layer) : getComputedStyle(track, '::after')
      return transform === 'none' ? 0 : new DOMMatrix(transform).m41
    })
    expect(await knob()).toBe(0)
    expect(await press(60)).toEqual([180])
    const middle = await knob()
    expect(middle).toBeGreaterThan(1)
    expect(middle).toBeLessThan(21)
    await press(0)
    expect(await knob()).toBeCloseTo(middle, 0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await release(page)
    expect(await knob()).toBe(0)
    await control.click()
    expect(await knob()).toBe(22)
  })
}

test.describe('a tab strip that does not fit', () => {
  const narrow = async (page: Page) => {
    await open(page)
    // The policy allows no inline style, so size the wrappers through the DOM.
    await page.locator('.narrow').evaluateAll((all: HTMLElement[]) => { for (const element of all) element.style.width = '220px' })
  }
  const clear = (tab: Locator) => tab.evaluate((element) => {
    const strip = element.parentElement!
    const [a, b] = [element.getBoundingClientRect(), strip.getBoundingClientRect()]
    return a.left >= b.left - 0.5 && a.right <= b.right + 0.5
  })

  test('fades each edge that hides tabs and keeps the selected tab in view', async ({ page }) => {
    await narrow(page)
    const strip = groupOf(page, 'Narrow tabs')
    await expect(strip).toHaveAttribute('data-clipped', 'right')
    expect(await strip.evaluate(element => getComputedStyle(element).maskImage)).toContain('linear-gradient')
    await strip.getByRole('tab', { name: 'Notification settings' }).click()
    await expect(strip).toHaveAttribute('data-clipped', 'both')
    await strip.getByRole('tab', { name: 'Notification settings' }).press('End')
    await expect(strip.getByRole('tab', { name: 'Log' })).toBeFocused()
    await expect(strip).toHaveAttribute('data-clipped', 'left')
    expect(await clear(strip.getByRole('tab', { name: 'Log' }))).toBe(true)
    await page.locator('.narrow').first().evaluate((element: HTMLElement) => { element.style.width = '900px' })
    await expect(strip).not.toHaveAttribute('data-clipped')
    expect(await page.evaluate(() => scrollY)).toBe(0)
  })

  test('names the physical edges right to left', async ({ page }) => {
    await narrow(page)
    const strip = groupOf(page, 'Right-to-left tabs')
    await expect(strip).toHaveAttribute('data-clipped', 'left')
    await strip.getByRole('tab', { name: 'Up' }).press('End')
    await expect(strip.getByRole('tab', { name: 'Log' })).toBeFocused()
    await expect(strip).toHaveAttribute('data-clipped', 'right')
    await page.keyboard.press('ArrowRight')
    await expect(strip.getByRole('tab', { name: 'Notification settings' })).toBeFocused()
  })

  test('fades when new tabs no longer fit', async ({ page }) => {
    await narrow(page)
    const strip = groupOf(page, 'Growing tabs')
    await expect(strip).not.toHaveAttribute('data-clipped')
    await page.getByRole('button', { name: 'Add tabs' }).click()
    await expect(strip).toHaveAttribute('data-clipped', 'right')

    // A label that grows, as a count does, cannot push the selected tab out of view.
    const selected = strip.getByRole('tab', { name: 'Overview' })
    await selected.click()
    await strip.getByRole('tab', { name: 'Up' }).evaluate((element) => { element.textContent = 'Up, with a long count of 1,000' })
    await expect.poll(() => clear(selected)).toBe(true)
    // The reader's own scrolling stays.
    await strip.evaluate((element) => { element.scrollLeft = 0 })
    await page.getByRole('button', { name: 'Add tabs' }).click()
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    expect(await strip.evaluate(element => element.scrollLeft)).toBe(0)
  })
})

test('forced colors mark the selected tab with a border, change no width, and glide nothing', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors')
  await open(page)
  const tabs = groupOf(page, 'Tabs')
  const width = () => tabs.evaluate(element => element.getBoundingClientRect().width)
  const before = await width()
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await width()).toBeCloseTo(before, 1)
  await chooseAndHold(itemOf(tabs, 'tab', 'All'), 0)
  await expect(itemOf(tabs, 'tab', 'All')).toHaveCSS('border-top-width', '2px')
  await expect(tabs).not.toHaveAttribute('data-glide')
  expect(await glides(page)).toBe(0)
})
