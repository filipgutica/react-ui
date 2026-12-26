import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const open = async (page: Page, example = '') => {
  await page.goto(example ? `/?example=${example}` : '/')
}
const box = async (locator: Locator) => (await locator.boundingBox())!

test.afterEach(async ({ page }) => {
  if (page.url() === 'about:blank') return
  // The page is served with style-src 'self', so this fails when anything writes a <style> element.
  expect(await page.evaluate(() => window.violations)).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility violations in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await open(page)
    // The fixture has no styles of its own, so it takes the page colours here.
    await page.evaluate(() => {
      document.body.style.background = 'var(--color-bg)'
      document.body.style.color = 'var(--color-text)'
    })
    const results = await new AxeBuilder({ page }).disableRules(['page-has-heading-one', 'heading-order']).analyze()
    expect(results.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([])
    await page.getByRole('button', { name: 'Edit Buy milk' }).click()
    const dialog = await new AxeBuilder({ page }).include('dialog[open]').analyze()
    expect(dialog.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([])
  })
}

test('does not scroll sideways at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('leaves the page around it alone', async ({ page }) => {
  await open(page, 'stubborn')
  // tokens.css sets the custom properties and the colour scheme on the root, so leave those out.
  const styles = () => page.getByRole('button', { name: 'After the menu' }).evaluate(element => [...getComputedStyle(element)]
    .filter(name => !name.startsWith('--') && name !== 'color-scheme')
    .map(name => `${name}: ${getComputedStyle(element).getPropertyValue(name)}`))
  const loaded = await styles()
  await page.evaluate(() => { for (const sheet of document.styleSheets) sheet.disabled = true })
  expect(loaded).toEqual(await styles())
})

test('honours the hidden attribute', async ({ page }) => {
  await open(page, 'stubborn')
  await expect(page.getByText('Hidden', { exact: true })).toBeHidden()
})

test.describe('tasks', () => {
  test('adding keeps focus in the field, from Enter, Add, and a due preset', async ({ page, isMobile }) => {
    await open(page, 'tasks')
    const field = page.getByRole('textbox', { name: 'New task' })
    const press = (locator: Locator) => isMobile ? locator.tap() : locator.click()
    await page.evaluate(() => {
      (window as unknown as { blurs: number }).blurs = 0
      document.querySelector('.fg-quick-entry input')!.addEventListener('blur', () => { (window as unknown as { blurs: number }).blurs += 1 })
    })
    await press(field)
    await field.pressSequentially('Bread')
    await press(page.getByRole('button', { name: 'Tomorrow Fri, 9:00 AM' }))
    await field.press('Enter')
    await field.pressSequentially('Eggs')
    await press(page.getByRole('button', { name: 'Add', exact: true }))
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('')
    // A blur, even one that focus follows straight back, closes a phone's keyboard.
    expect(await page.evaluate(() => (window as unknown as { blurs: number }).blurs)).toBe(0)
    await expect(page.getByRole('button', { name: 'Edit Bread Tomorrow, Fri, 9:00 AM' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit Eggs', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'No date' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('a row has separate targets, at least 44px on a phone', async ({ page, isMobile }) => {
    await open(page, 'tasks')
    const row = page.getByRole('listitem').first()
    const targets = [row.locator('.fg-task-row__check'), row.getByRole('button', { name: 'Edit Buy milk' }), row.getByRole('button', { name: 'More actions for Buy milk' })]
    let end = 0
    for (const target of targets) {
      const { x, width, height } = await box(target)
      expect(x).toBeGreaterThanOrEqual(end)
      end = x + width
      if (isMobile) {
        expect(width).toBeGreaterThanOrEqual(44)
        expect(height).toBeGreaterThanOrEqual(44)
      }
    }
    if (isMobile) {
      // The small Retry button draws 32px and still takes a tap 5px above its edge.
      const retry = await box(page.getByRole('button', { name: 'Retry' }))
      expect(retry.height).toBe(32)
      await page.touchscreen.tap(retry.x + retry.width / 2, retry.y - 5)
      await expect(page.getByRole('button', { name: 'Retry' })).toBeHidden()
    }
    // The corner of the check's target, away from the mark, still ticks.
    const check = await box(targets[0]!)
    await page.mouse.click(check.x + 3, check.y + 3)
    await expect(row.getByRole('checkbox')).toBeChecked()
    await expect(page.getByRole('dialog')).toBeHidden()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(row.getByRole('checkbox')).not.toBeChecked()
  })

  test('a disabled row dims its task and not its note', async ({ page }) => {
    await open(page, 'stubborn')
    const opacity = (locator: Locator) => locator.evaluate((element) => {
      let product = 1
      for (let node: Element | null = element; node; node = node.parentElement) product *= Number(getComputedStyle(node).opacity)
      return product
    })
    expect(await opacity(page.getByText('Call Sam'))).toBeCloseTo(0.58)
    expect(await opacity(page.getByText('Not saved'))).toBe(1)
    expect(await opacity(page.getByRole('button', { name: 'Retry' }))).toBe(1)
  })

  test('fields are at least 16px on a touch screen', async ({ page, isMobile }) => {
    test.skip(!isMobile)
    await open(page)
    const sizes = await page.locator('.fg-input, .fg-select, .fg-textarea').evaluateAll(all => all.map(element => parseFloat(getComputedStyle(element).fontSize)))
    expect(sizes.length).toBeGreaterThan(5)
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16)
  })

  test('search clears on Escape', async ({ page }) => {
    await open(page, 'tasks')
    const search = page.getByRole('searchbox', { name: 'Search tasks' })
    await search.fill('milk')
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await search.press('Escape')
    await expect(search).toHaveValue('')
    await expect(page.getByRole('listitem')).toHaveCount(2)
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`a search with no match says so and offers a way back in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await open(page, 'tasks')
      const search = page.getByRole('searchbox', { name: 'Search tasks' })
      const clear = page.getByRole('button', { name: 'Clear search' })
      const status = page.getByRole('status').first()
      // The live region is there before its text, or a screen reader misses the first message.
      await expect(status).toBeEmpty()
      await expect(clear).toHaveCount(0)
      await search.fill('groceries')
      await expect(status).toHaveText('No tasks match “groceries”.')
      await page.evaluate(() => {
        document.body.style.background = 'var(--color-bg)'
        document.body.style.color = 'var(--color-text)'
      })
      const { violations } = await new AxeBuilder({ page }).disableRules(['page-has-heading-one']).analyze()
      expect(violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([])
      await clear.focus()
      await page.keyboard.press('Enter')
      await expect(search).toHaveValue('')
      await expect(search).toBeFocused()
      await expect(page.getByRole('listitem')).toHaveCount(2)
      await expect(status).toBeEmpty()
    })
  }

  test('a task added during a search with no match is shown and announced', async ({ page }) => {
    await open(page, 'tasks')
    const search = page.getByRole('searchbox', { name: 'Search tasks' })
    const status = page.getByRole('status').first()
    await search.fill('groceries')
    await page.getByRole('textbox', { name: 'New task' }).fill('Bread')
    await page.getByRole('textbox', { name: 'New task' }).press('Enter')
    await expect(page.getByRole('button', { name: 'Edit Bread' })).toBeVisible()
    await expect(search).toHaveValue('')
    await expect(status).toHaveText('Added Bread.')
    // An old message does not come back after the next search.
    await search.fill('milk')
    await expect(status).toBeEmpty()
  })

  test('an empty list says so', async ({ page }) => {
    await open(page, 'tasks')
    for (const title of ['Buy milk', 'Book the dentist']) {
      await page.getByRole('button', { name: `More actions for ${title}` }).click()
      await page.getByRole('menuitem', { name: 'Delete' }).click()
    }
    await expect(page.getByRole('status').first()).toHaveText('No tasks.')
  })
})

test.describe('on a narrow screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 })
    await open(page, 'narrow')
  })

  test('card actions that do not fit wrap under the title', async ({ page }) => {
    const card = page.getByTestId('three-actions')
    const title = await box(card.getByRole('heading'))
    const outer = await box(card)
    // One line of text, not one letter on each line.
    expect(title.height).toBeLessThan(30)
    for (const name of ['Download PDF', 'Share report', 'View history']) {
      const button = await box(card.getByRole('button', { name }))
      expect(button.y).toBeGreaterThanOrEqual(title.y + title.height)
      expect(button.x).toBeGreaterThan(outer.x)
      expect(button.x + button.width).toBeLessThan(outer.x + outer.width)
    }
  })

  test('one card action stays beside a title or a description that wraps', async ({ page }) => {
    for (const [id, text] of [['compact', 'h3'], ['one-action', 'h3'], ['one-action-described', 'p']] as const) {
      const card = page.getByTestId(id)
      const words = await box(card.locator(text))
      const button = await box(card.getByRole('button'))
      expect(words.height).toBeGreaterThan(30)
      expect(button.x).toBeGreaterThanOrEqual(words.x + words.width)
      expect(button.y).toBeLessThan(words.y + words.height)
    }
  })

  test('an icon action stays square when actions wrap', async ({ page }) => {
    const icon = await box(page.getByTestId('mixed').getByRole('button', { name: 'Refresh' }))
    expect(icon.width).toBe(icon.height)
  })

  test('the header shows the current link and fades the edge that hides links', async ({ page }) => {
    const strip = page.getByRole('navigation', { name: 'Site links' })
    await expect(strip.getByRole('link', { name: 'Product examples' })).toBeInViewport({ ratio: 1 })
    await expect(strip).toHaveAttribute('data-clipped', 'left')
    expect(await strip.evaluate(element => getComputedStyle(element).maskImage)).toContain('linear-gradient')
    await page.getByRole('button', { name: 'Open the first page' }).click()
    await expect(strip.getByRole('link', { name: 'Overview' })).toBeInViewport({ ratio: 1 })
    await expect(strip).toHaveAttribute('data-clipped', 'right')
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0])
  })
})

test.describe('dialog', () => {
  test('edits a task and gives focus back to its row', async ({ page, isMobile }) => {
    await open(page, 'tasks')
    await page.getByRole('button', { name: 'Edit Buy milk' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit task' })
    await expect(dialog.getByRole('textbox', { name: 'Title' })).toBeFocused()
    if (isMobile) {
      const { x, y, width, height } = await box(dialog)
      const view = page.viewportSize()!
      expect([x, width]).toEqual([0, view.width])
      expect(Math.round(y + height)).toBe(view.height)
    }
    await dialog.getByRole('textbox').fill('Buy oat milk')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: 'Edit Buy oat milk' })).toBeFocused()
  })

  test('closes from the backdrop and Escape, but not from a drag that starts inside', async ({ page, isMobile }) => {
    await open(page, 'overlays')
    const trigger = page.getByRole('button', { name: 'Open dialog' })
    const dialog = page.getByRole('dialog', { name: 'Delete the list?' })
    await expect(dialog).toBeHidden()
    await trigger.click()
    await expect(dialog).toHaveAccessibleDescription('This removes its 12 tasks.')
    const { x, y, width } = await box(dialog)
    await page.mouse.move(x + width / 2, y + 20)
    await page.mouse.down()
    await page.mouse.move(x + width / 2, 5)
    await page.mouse.up()
    await expect(dialog).toBeVisible()
    if (isMobile) await page.touchscreen.tap(20, 5)
    else await page.mouse.click(20, 5)
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await trigger.click()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('stays open when the app refuses to close it', async ({ page }) => {
    await open(page, 'stubborn')
    await page.getByRole('button', { name: 'Fixture menu' }).click()
    await page.getByRole('menuitem', { name: 'Edit' }).click()
    const dialog = page.getByRole('dialog', { name: 'Unsaved' })
    await expect(dialog).toBeVisible()
    for (const count of ['1', '2', '3']) {
      await page.keyboard.press('Escape')
      await expect(dialog.getByRole('textbox', { name: 'Asked' })).toHaveValue(count)
      await expect(dialog).toBeVisible()
    }
    await dialog.getByRole('button', { name: 'Discard' }).click()
    await expect(page.getByRole('button', { name: 'Fixture menu' })).toBeFocused()
  })

  test('reads its focus targets when it needs them, and does not reopen when they change', async ({ page }) => {
    await open(page, 'stubborn')
    await page.getByRole('button', { name: 'Fixture menu' }).click()
    await page.getByRole('menuitem', { name: 'Edit' }).click()
    const title = page.getByRole('textbox', { name: 'Title' })
    await expect(title).toBeFocused()
    await page.keyboard.type('abc')
    await expect(title).toHaveValue('abc')
    await expect(title).toBeFocused()
    await page.getByRole('button', { name: 'Move on' }).click()
    await expect(page.getByRole('button', { name: 'After the menu' })).toBeFocused()
  })

  test('a sheet slides out before it leaves', async ({ page }) => {
    await open(page, 'overlays')
    await page.getByRole('button', { name: 'Open sheet' }).click()
    const sheet = page.getByRole('dialog', { name: 'Filters' })
    await expect(sheet).toBeVisible()
    await expect.poll(async () => { const { x, width } = await box(sheet); return Math.round(x + width) }).toBe(page.viewportSize()!.width)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(page.getByRole('button', { name: 'Open sheet' })).toBeFocused()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Open sheet' }).click()
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
  })

  test('the image viewer pans on a phone and fits on a wide screen', async ({ page, isMobile }) => {
    await open(page, 'overlays')
    await page.getByRole('button', { name: 'Open picture' }).click()
    const width = async () => (await box(page.getByRole('img'))).width
    if (isMobile) await expect.poll(width).toBe(800)
    else await expect.poll(width).toBeLessThanOrEqual(800)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})

test('the menu follows the menu button keys', async ({ page, isMobile, browserName }) => {
  test.skip(isMobile)
  await open(page, 'stubborn')
  const trigger = page.getByRole('button', { name: 'Fixture menu' })
  await trigger.focus()
  await trigger.press('ArrowUp')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(page.getByRole('menuitem', { name: 'One' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'One' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('menu')).toBeHidden()
  // Safari leaves plain buttons out of the Tab order unless a system setting is on.
  if (browserName === 'chromium') await expect(page.getByRole('button', { name: 'After the menu' })).toBeFocused()
})

test('a menu in a dialog is on top of it, and Escape closes the menu alone', async ({ page }) => {
  await open(page, 'stubborn')
  await page.getByRole('button', { name: 'Fixture menu' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Dialog menu' }).click()
  const item = page.getByRole('menuitem', { name: 'Inside' })
  await item.click({ trial: true })
  await page.keyboard.press('Escape')
  await expect(item).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Dialog menu' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: 'Asked' })).toHaveValue('0')
})

test('a press outside closes the menu and keeps the focus it moves', async ({ page, isMobile }) => {
  await open(page, 'stubborn')
  const trigger = page.getByRole('button', { name: 'Fixture menu' })
  await trigger.click()
  await expect(page.getByRole('menu')).toBeVisible()
  const field = page.getByRole('textbox', { name: 'Search' })
  if (isMobile) await field.tap()
  else await field.click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(field).toBeFocused()
  await trigger.click()
  await trigger.click()
  await expect(page.getByRole('menu')).toHaveCount(0)
})

test('the slider follows a press, a drag, and the keyboard', async ({ page, isMobile }) => {
  await open(page, 'choices')
  const slider = page.getByRole('slider', { name: 'Volume' })
  const track = await box(page.locator('.fg-slider__track'))
  const thumb = page.locator('.fg-slider__thumb')
  const y = track.y + track.height / 2
  const value = async () => Number(await slider.getAttribute('aria-valuenow'))
  if (isMobile) await page.touchscreen.tap(track.x + track.width * 0.75, y)
  else await page.mouse.click(track.x + track.width * 0.75, y)
  expect(Math.abs(await value() - 75)).toBeLessThanOrEqual(1)
  await expect(slider).toBeFocused()
  await slider.press('End')
  // At each end the thumb is flush with the track.
  const right = async () => { const { x, width } = await box(thumb); return x + width }
  expect(await right()).toBeCloseTo(track.x + track.width, 0)
  await expect(thumb).toHaveCSS('outline-style', 'solid')
  // An app that prevents a press keeps the value, also from the touch events that follow it.
  const end = await value()
  await page.evaluate(() => document.addEventListener('pointerdown', event => event.preventDefault(), { capture: true, once: true }))
  if (isMobile) await page.touchscreen.tap(track.x + track.width * 0.25, y)
  else await page.mouse.click(track.x + track.width * 0.25, y)
  expect(await value()).toBe(end)
  if (isMobile) return
  await page.mouse.move(track.x + track.width - 4, y)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width / 2, y, { steps: 4 })
  await page.mouse.move(track.x - 40, y, { steps: 4 })
  await page.mouse.up()
  expect(await value()).toBe(0)
  expect((await box(thumb)).x).toBeCloseTo(track.x, 0)
})

test('choices work from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await open(page, 'choices')
  await page.getByRole('radio', { name: 'Solo' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Team' })).toBeChecked()
  await page.getByRole('slider', { name: 'Volume' }).press('ArrowRight')
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '41')
  await page.getByRole('switch', { name: 'Reminders' }).press('Space')
  await expect(page.getByRole('switch', { name: 'Reminders' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Board' }).click()
  await expect(page.getByRole('button', { name: 'Board' })).toHaveAttribute('aria-pressed', 'true')
})

test.describe('the navigation drawer', () => {
  test.skip(({ isMobile }) => !isMobile)

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`gives focus to the new page's heading by itself, with motion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await open(page, 'pages')
      const drawer = page.getByRole('dialog', { name: 'Pages' })
      for (const name of ['Second', 'First']) {
        await page.getByRole('button', { name: /^Pages/ }).tap()
        await drawer.getByRole('link', { name }).tap()
        await expect(drawer).toBeHidden()
        await expect(page.getByRole('heading', { name })).toBeFocused()
      }
      await page.getByRole('button', { name: /^Pages/ }).tap()
      await page.goBack()
      await expect(drawer).toBeHidden()
      await expect(page.getByRole('heading', { name: 'Second' })).toBeFocused()
    })
  }

  test('gives focus to its button when the / key opened it and Escape closes it', async ({ page }) => {
    await open(page, 'pages')
    await page.keyboard.press('/')
    await expect(page.getByRole('searchbox', { name: 'Find a page' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Pages' })).toBeHidden()
    await expect(page.getByRole('button', { name: /^Pages/ })).toBeFocused()
  })
})
