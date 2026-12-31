import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.use({ actionTimeout: 5_000 })

const url = '/?example=thread-updates'
const prompts = (page: Page) => page.getByRole('list', { name: 'Prompts' })
const plan = (page: Page) => page.getByRole('list', { name: 'Plan' })
const prompt = (page: Page, name: RegExp) => prompts(page).getByRole('button', { name })
const update = (page: Page) => page.getByRole('button', { name: 'Receive an update' }).click()

const live = (page: Page) => page.getByRole('region', { name: 'Live thread record' })

test.afterEach(async ({ page }) => { expect(await page.evaluate(() => window.violations ?? [])).toEqual([]) })

for (const colorScheme of ['light', 'dark'] as const) {
  test(`every state is accessible and fits its place in ${colorScheme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'One engine is enough to check names, roles, and contrast.')
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const width of [1240, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      // The docs have the page's own ground, which contrast depends on. The same address would keep the page, so leave it first.
      await page.goto('about:blank')
      await page.goto('http://127.0.0.1:5186/#/components/thread-record')
      // Two updates in, an agent is blocked.
      await update(page)
      await update(page)
      await page.getByRole('radiogroup', { name: 'Freshness' }).or(page.getByRole('group', { name: 'Freshness' })).getByText('Stale').click()
      await live(page).getByRole('button', { name: /^What should a new member get/ }).click()
      await live(page).getByRole('list', { name: 'Prompts' }).getByRole('button', { name: /^Email people the day before a tool is due Oct/ }).click()
      for (const name of [/^Done Build the email/, /^Revised Test the time zones/, /^Review the email/]) await live(page).getByRole('button', { name }).click()
      expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]), `${width}px`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width)
    }
  })
}

test('each control is a full target on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  await prompt(page, /^Email people the day before a tool is due Oct/).click()
  const small = await page.locator('.fg-thread-record :is(button, a, summary)').evaluateAll(controls => controls.map(control => ({ name: control.textContent, height: control.getBoundingClientRect().height })).filter(({ height }) => height < 43.5))
  expect(small).toEqual([])
})

test('the arrow keys move through the prompts, and Tab goes on to the chosen one', async ({ page }) => {
  await page.setViewportSize({ width: 1240, height: 860 })
  await page.goto(url)
  const chosen = prompts(page).locator('[aria-current="true"]')
  await expect(chosen).toContainText('Let people choose')
  await chosen.focus()
  await page.keyboard.press('ArrowUp')
  await expect(chosen).toContainText('Email people the day before')
  await expect(chosen).toBeFocused()
  await expect(chosen).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('End')
  await expect(chosen).toContainText('Unassigned work')
  await expect(page.getByRole('article', { name: 'Unassigned work' })).toContainText('The test mailbox is full')
  await page.keyboard.press('Home')
  await expect(prompts(page).locator('[tabindex="0"]')).toHaveCount(1)
})

test('a plan step and a link to a revision lead to their place in the history', async ({ page }) => {
  await page.setViewportSize({ width: 1240, height: 860 })
  await page.goto(url)
  await plan(page).getByRole('button', { name: /Send the email/ }).click()
  await expect(prompts(page).locator('[aria-current="true"]')).toContainText('Email people the day before')
  const row = page.getByRole('list', { name: 'Work', exact: true }).getByRole('button', { name: /^Done Send the email/ })
  await expect(row).toBeFocused()
  await expect(row).toBeInViewport()
  await page.getByRole('article').getByRole('button', { name: 'Let people choose an email or a text message' }).click()
  await expect(page.getByRole('heading', { level: 4, name: 'Let people choose an email or a text message' })).toBeFocused()
})

test('updates move neither the page nor what the reader opened', async ({ page }) => {
  await page.goto(url)
  await prompt(page, /^Let people choose/).focus()
  const vote = page.getByRole('button', { name: /^What should a new member get/ })
  await vote.click()
  await vote.evaluate(element => element.scrollIntoView({ block: 'center' }))
  const top = async () => (await vote.boundingBox())!.y
  const before = await top()
  // From a script, because a click would scroll the page to the button.
  for (let count = 0; count < 4; count += 1) await page.getByRole('button', { name: 'Receive an update' }).evaluate((element: HTMLElement) => element.click())
  await expect(page.getByRole('button', { name: /^The account is ready, so carry on 09:30/ })).toHaveCount(1)
  await expect(vote).toHaveAttribute('aria-expanded', 'true')
  await expect(vote).toBeFocused()
  expect(Math.abs(await top() - before)).toBeLessThanOrEqual(1)
})

test('an update holds the row at the top of the window when nothing has focus', async ({ page }) => {
  await page.goto('/?example=thread-record-long')
  const row = page.getByRole('button', { name: /^Work 8300/ })
  await row.evaluate(element => element.scrollIntoView({ block: 'start' }))
  const before = (await row.boundingBox())!.y
  await page.getByRole('button', { name: 'Update' }).evaluate((element: HTMLElement) => element.click())
  await expect(page.getByRole('button', { name: /^Done The last result Result/ })).toHaveCount(1)
  expect(Math.abs((await row.boundingBox())!.y - before)).toBeLessThanOrEqual(1)
})

for (const focused of [true, false]) {
  test(`an update moves neither the prompts nor the page beside them ${focused ? 'with' : 'without'} the focus there`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'The prompts scroll by themselves only in the wide layout.')
    await page.setViewportSize({ width: 1240, height: 860 })
    await page.goto('/?example=thread-record-long')
    const last = prompt(page, /^Prompt 400/)
    const work = page.getByRole('button', { name: /^Work 8010/ })
    // The box that scrolls, not the list in it: engines disagree on where a list that is taller than the window is nearest.
    const box = prompts(page).locator('..')
    await box.evaluate(element => element.scrollIntoView({ block: 'start' }))
    // At the top of either there is no place to hold.
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
    expect(await box.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
    if (focused) await last.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }))
    const rows = async () => {
      for (const row of [last, work]) await expect(row).toBeInViewport()
      return [(await last.boundingBox())!.y, (await work.boundingBox())!.y]
    }
    const before = await rows()
    await page.getByRole('button', { name: 'Update' }).evaluate((element: HTMLElement) => element.click())
    await expect(prompt(page, /^A prompt that arrived late/)).toHaveCount(1)
    const after = await rows()
    for (const index of [0, 1]) expect(Math.abs(after[index]! - before[index]!), `row ${index}`).toBeLessThanOrEqual(1)
    if (focused) await expect(last).toBeFocused()
  })
}

test('a focused prompt that the list hides does not move the list', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The prompts scroll by themselves only in the wide layout.')
  // The window has room for the prompt, so only the short list hides it.
  await page.setViewportSize({ width: 1240, height: 4000 })
  await page.goto('/?example=thread-record-long')
  await prompt(page, /^Prompt 400/).evaluate((element: HTMLElement) => element.focus({ preventScroll: true }))
  const list = prompts(page).locator('..')
  await list.evaluate((element) => { element.style.maxHeight = '400px'; element.scrollTop = 110 })
  await page.getByRole('button', { name: 'Update' }).evaluate((element: HTMLElement) => element.click())
  await expect(prompt(page, /^A prompt that arrived late/)).toHaveCount(1)
  expect(await list.evaluate(element => element.scrollTop)).toBe(110)
  await expect(prompt(page, /^Prompt 400/)).toBeFocused()
})

test('the layout follows the panel and not the window, and keeps what is open', async ({ page, isMobile }) => {
  test.skip(isMobile, 'It needs a wide window.')
  await page.setViewportSize({ width: 1240, height: 860 })
  await page.goto('/?example=thread-record')
  await expect(prompt(page, /^Let people choose/)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: /^What should a new member get/ }).click()
  await page.getByRole('button', { name: 'Resize the panel' }).click()
  await expect(page.getByRole('article', { name: /^Let people choose/ })).toContainText('Dissent: The workshop lead expects')
  await page.getByRole('button', { name: 'Resize the panel' }).click()
  await expect(prompt(page, /^Let people choose/)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Dissent: The workshop lead expects')).toBeVisible()
})

test('the longest record opens and updates without a long wait', async ({ page }) => {
  await page.setViewportSize({ width: 1240, height: 860 })
  await page.goto('/?example=thread-record-long')
  await expect(prompt(page, /^Prompt 400/)).toBeInViewport()
  await expect(prompt(page, /^Prompt 351/)).toHaveCount(1)
  await expect(prompt(page, /^Prompt 350/)).toHaveCount(0)
  const took = await page.getByRole('button', { name: 'Update' }).evaluate(async (element: HTMLElement) => {
    const start = performance.now()
    element.click()
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)))
    return performance.now() - start
  })
  test.info().annotations.push({ type: 'update', description: `${Math.round(took)} ms` })
  console.log(`update of 10,000 entries: ${Math.round(took)} ms`)
  expect(took).toBeLessThan(2000)
})
