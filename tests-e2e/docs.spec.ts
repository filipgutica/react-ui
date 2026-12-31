import { readFileSync } from 'node:fs'

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import { componentDocs } from '../docs/src/component-docs.js'

test.use({ baseURL: 'http://127.0.0.1:5186' })

declare global {
  interface Window { copied?: string }
}

/** The shared list as it was before this site joined it. */
const olderList = ['filip-stack', 'design-system'].map(id => ({ id, label: id === 'filip-stack' ? 'Filip Stack' : 'Design system', href: `https://filipgutica.github.io/${id}/`, repository: `https://github.com/filipgutica/${id}` }))

const problems = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const seen: string[] = []
  problems.set(page, seen)
  // A policy violation is a console error too.
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) seen.push(message.text()) })
  page.on('pageerror', error => seen.push(error.message))
  await page.route('https://filipgutica.github.io/react-ui/projects.json', route => route.fulfill({ json: olderList, headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (text: string) => { window.copied = text; return Promise.resolve() } } })
  })
})

test.afterEach(({ page }) => { expect(problems.get(page)).toEqual([]) })

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const toggle = (page: Page) => page.getByRole('button', { name: /^Components/ })
const drawer = (page: Page) => page.getByRole('dialog', { name: 'Components' })
const pages = [
  ['#/', 'Component library'], ['#/themes', 'Themes'], ['#/page-classes', 'Page classes'], ['#/examples/tasks', 'Task list'], ['#/examples/task-actions', 'Task actions'],
  ...componentDocs.map(({ slug, title }) => [`#/components/${slug}`, title]),
] as [hash: string, title: string][]

const parts = 4
for (const colorScheme of ['light', 'dark'] as const) {
  for (let part = 0; part < parts; part += 1) {
    test(`pages and sandboxes are accessible and fit the screen in ${colorScheme}, part ${part + 1} of ${parts}`, async ({ page, isMobile, browserName }) => {
      test.skip(browserName === 'webkit', 'One engine is enough to check names, roles, and contrast.')
      test.setTimeout(90_000)
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      if (isMobile) await page.setViewportSize({ width: 320, height: 700 })
      const check = async (title: string) => {
        await expect(heading(page)).toHaveText(title)
        await expect(page).toHaveTitle(`${title} · React UI`)
        // A header inside the page has the same landmarks as the page's own header.
        const { violations } = await new AxeBuilder({ page }).disableRules(title.startsWith('Site header') ? ['landmark-unique'] : []).analyze()
        expect.soft(violations.map(({ id, nodes }) => [title, id, nodes.map(node => node.target)])).toEqual([])
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), title).toBeLessThanOrEqual(page.viewportSize()!.width)
      }
      await page.goto('/')
      for (const [hash, title] of pages.filter((_, index) => index % parts === part)) {
        await page.goto(`/${hash}`)
        await check(title)
        if (!hash.startsWith('#/components/')) continue
        await page.getByRole('main').getByRole('link', { name: 'Open sandbox' }).click()
        await check(`${title} sandbox`)
      }
    })
  }
}

test('a deep link opens its page, marks its row, and Back returns to the page before', async ({ page, isMobile }) => {
  await page.goto('/#/components/select')
  await expect(heading(page)).toHaveText('Select')
  if (isMobile) await expect(toggle(page)).toHaveText('Components: Select')
  else await expect(page.getByRole('navigation', { name: 'Components' }).locator('[aria-current]')).toHaveText('Select')
  await page.getByRole('link', { name: 'Open sandbox' }).click()
  await expect(heading(page)).toHaveText('Select sandbox')
  await expect(heading(page)).toBeFocused()
  await page.goBack()
  await expect(heading(page)).toHaveText('Select')
  await page.goto('/#/components/nothing')
  await expect(heading(page)).toHaveText('Page not found')
})

test('links to the old one-page site still arrive', async ({ page }) => {
  await page.goto('/')
  for (const [anchor, title] of [
    ['tasks', 'Task list'], ['task-actions', 'Task actions'], ['stat-tiles', 'Stat card'], ['buttons', 'Button'], ['fields', 'Field'],
    ['choices', 'Checkbox'], ['overlays', 'Dialog'], ['status', 'Alert'], ['structure', 'Card'],
  ]) {
    await page.goto(`/#${anchor}`)
    await expect(heading(page)).toHaveText(title!)
  }
})

test('the project menu shows React UI as current when the shared list lacks it', async ({ page, isMobile }) => {
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: 'Projects' })
  const summary = page.locator('summary', { hasText: 'React UI' })
  await summary.click()
  await expect(menu.getByRole('link')).toHaveText(['Filip Stack', 'React UI', 'Design system'])
  await expect(menu.locator('[aria-current="page"]')).toHaveText('React UI')
  await expect(menu.getByRole('link', { name: 'React UI' })).toHaveAttribute('href', 'https://filipgutica.github.io/react-ui/')
  await expect(menu.getByRole('link', { name: 'Filip Stack' })).toHaveAttribute('href', 'https://filipgutica.github.io/filip-stack/')
  if (isMobile) expect((await menu.getByRole('link', { name: 'React UI' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(summary).toBeFocused()
})

test('the appearance and the theme stay after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/#/themes')
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent'))
  await page.getByRole('radio', { name: /^Dark/ }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  // Read after Dark, which changes the accent too, so that only Fern's styles can end the wait.
  const before = await accent()
  await page.getByRole('radio', { name: 'Fern' }).check()
  await expect.poll(accent).not.toBe(before)
  const chosen = await accent()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect.poll(accent).toBe(chosen)
  await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true')
})

test('a pasted VS Code theme keeps the page until the reader picks an appearance', async ({ page, isMobile }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/#/themes')
  await page.getByRole('radio', { name: /^Light/ }).check()
  const root = page.locator('html')
  const token = (name: string) => page.evaluate(property => getComputedStyle(document.documentElement).getPropertyValue(property), name)
  const plain = await token('--color-accent')
  const field = page.getByRole('textbox', { name: 'Theme JSON' })
  const apply = page.getByRole('button', { name: 'Apply theme' })

  await field.fill('{ "colors": ')
  await apply.click()
  await expect(field).toBeFocused()
  await expect(field).toHaveAccessibleDescription(/could not be parsed/)
  await expect(root).toHaveAttribute('data-theme', 'light')

  await field.fill('{ /* mine */ "name": "Night test", "type": "dark", "colors": { "editor.background": "#101820", "editor.foreground": "#f0f4f8", "button.background": "#ffb454", }, }')
  await apply.click()
  await expect(page.getByText(/^Applied Night test\./)).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Night test' })).toBeChecked()
  const dark = async () => {
    await expect(root).toHaveAttribute('data-theme', 'dark')
    expect(await token('--color-bg')).toBe('#101820')
    expect(await token('--color-accent')).toBe(await token('--color-project-dark'))
  }
  await dark()
  expect(await token('--color-accent')).not.toBe(plain)

  // Another appearance ends the theme, and what the page says about it.
  await page.getByRole('radio', { name: /^Dark/ }).check()
  await expect(page.getByText(/^Applied Night test\./)).toHaveCount(0)
  await page.getByRole('radio', { name: /^Light/ }).check()
  await apply.click()
  await dark()

  // This page's example has an appearance picker of its own, which sets data-theme.
  await page.evaluate(() => { location.hash = '#/components/site-header' })
  await expect(heading(page)).toHaveText('Site header')
  await dark()
  await page.reload()
  await expect(heading(page)).toHaveText('Site header')
  await dark()

  await page.getByRole('banner').first().getByRole('button', { name: 'System theme' }).click()
  await expect(root).not.toHaveAttribute('data-theme')
  expect(await root.getAttribute('style') ?? '').toBe('')
  expect(await token('--color-accent')).toBe(plain)
  if (isMobile) return
  await page.goto('/#/themes')
  await expect(page.getByRole('radio', { name: 'Graphite Indigo' })).toBeChecked()
})

test('the skip link leaves the heading below the sticky bar', async ({ page, isMobile }) => {
  await page.goto('/#/components/button')
  await page.getByRole('region', { name: 'Props', exact: true }).evaluate(element => element.scrollIntoView({ behavior: 'instant' }))
  await expect(heading(page)).not.toBeInViewport()
  const link = page.locator('.fg-site-skip').first()
  await link.focus()
  await link.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(heading(page)).toBeInViewport({ ratio: 1 })
  const bar = (await page.locator(isMobile ? '.docs-nav' : '.docs-header').boundingBox())!
  await expect.poll(async () => (await heading(page).boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height)
})

test('the saved appearance applies before the app loads', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('tool-site-theme', 'dark') })
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/assets/index-*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(heading(page)).toHaveCount(0)
  release()
  await expect(heading(page)).toHaveText('Component library')
})

test('Copy gives the demo as it is in the repository', async ({ page }) => {
  await page.goto('/#/components/button')
  await page.getByRole('region', { name: 'Example' }).getByRole('button', { name: 'Copy code' }).click()
  await expect.poll(() => page.evaluate(() => window.copied)).toBe(readFileSync(`${import.meta.dirname}/../docs/src/demos/button.tsx`, 'utf8').trim())
})

test('a sandbox control changes the preview and the code', async ({ page }) => {
  await page.goto('/#/sandbox/button')
  await page.getByLabel('Variant').selectOption('danger')
  await page.getByRole('textbox', { name: 'Label' }).fill('Delete theme')
  await expect(page.locator('.fg-example__stage').getByRole('button', { name: 'Delete theme' })).toHaveAttribute('data-variant', 'danger')
  await page.getByRole('main').getByRole('button', { name: 'Copy code' }).click()
  await expect.poll(() => page.evaluate(() => window.copied)).toBe('import { Button } from \'@filipgutica/react-ui\'\n\n<Button variant="danger">Delete theme</Button>')
})

test('a choice in the appearance picker preview changes its control and code, and not the page', async ({ page }) => {
  await page.goto('/#/sandbox/appearance-picker')
  const preview = page.locator('.fg-example__stage')
  await preview.getByRole('button', { name: 'Dark theme' }).click()
  await expect(preview.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Value')).toHaveValue('dark')
  await expect(page.getByRole('main').locator('code').first()).toContainText('value="dark"')
  await page.getByLabel('Value').selectOption('light')
  await expect(preview.getByRole('button', { name: 'Light theme' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('banner').first().getByRole('button', { name: 'System theme' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('html')).not.toHaveAttribute('data-theme')
})

test('the first action on the home page names the page it opens', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('main').getByRole('link', { name: 'Start with Button' }).click()
  await expect(heading(page)).toHaveText('Button')
})

/** Whether the element, and nothing over it, is at its own centre. */
const onTop = (locator: Locator) => locator.evaluate((element) => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return element.contains(document.elementFromPoint(left + width / 2, top + height / 2))
})

test('the example header scrolls under the page\'s own navigation', async ({ page, isMobile }) => {
  await page.goto('/#/components/site-header')
  const example = page.locator('.fg-example__stage > .fg-site-header')
  const bar = page.locator(isMobile ? '.docs-nav' : '.docs-header')
  await expect(example).toBeVisible()
  await example.evaluate(element => window.scrollBy(0, element.getBoundingClientRect().top))
  await expect.poll(() => example.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
  await expect(bar).toBeInViewport({ ratio: 1 })
  expect(await onTop(bar)).toBe(true)
})

test('the example skip link shows over the page\'s own header', async ({ page }) => {
  await page.goto('/#/components/skip-link')
  const link = page.locator('.fg-example__stage > .fg-site-skip')
  await link.focus()
  await expect(link).toBeInViewport({ ratio: 1 })
  expect(await onTop(link)).toBe(true)
})

test.describe('sandbox controls on a phone', () => {
  test.skip(({ isMobile }) => !isMobile)

  test('stack when a pair would clip the selected variant', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/#/sandbox/button')
    const variant = page.getByLabel('Variant')
    await variant.selectOption('secondary')
    const box = (await variant.boundingBox())!
    expect((await page.getByLabel('Size').boundingBox())!.y).toBeGreaterThanOrEqual(box.y + box.height)
  })

  test('pair up, so the preview is in view from the start', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#/sandbox/button')
    const box = async (locator: Locator) => (await locator.boundingBox())!
    const variant = await box(page.getByLabel('Variant'))
    const size = await box(page.getByLabel('Size'))
    const label = await box(page.getByRole('textbox', { name: 'Label' }))
    const loading = await box(page.getByRole('checkbox', { name: 'Loading' }))
    const disabled = await box(page.getByRole('checkbox', { name: 'Disabled' }))
    expect(size.y).toBe(variant.y)
    expect(size.x).toBeGreaterThan(variant.x + variant.width)
    expect(label.x).toBe(variant.x)
    expect(label.x + label.width).toBeCloseTo(size.x + size.width, 0)
    expect(disabled.y).toBe(loading.y)
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await expect(page.locator('.fg-example__stage').getByRole('button')).toBeInViewport({ ratio: 1 })
  })
})

test.describe('the column', () => {
  test.skip(({ isMobile }) => isMobile)

  test('an example opens a sheet at the edge of the window', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#/sandbox/sheet')
    await page.locator('.fg-example__stage').getByRole('button').click()
    const { x, width } = (await page.getByRole('dialog').boundingBox())!
    expect(x + width).toBe(page.viewportSize()!.width)
  })

  test('Find opens a page from the keyboard', async ({ page }) => {
    await page.goto('/')
    const find = page.getByRole('searchbox', { name: 'Find a component' })
    const rows = page.getByRole('navigation', { name: 'Components' }).getByRole('link')
    // The page listens for the key a moment after it has loaded.
    await expect(async () => {
      await page.keyboard.press('/')
      await expect(find).toBeFocused({ timeout: 250 })
    }).toPass()
    await page.keyboard.type('nothing like it')
    await expect(page.getByText('No component matches nothing like it.')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(find).toHaveValue('')
    await page.keyboard.type('dropdown')
    await expect(rows.first()).toHaveText('Overflow menu')
    await page.keyboard.press('ArrowDown')
    await expect(rows.first()).toBeFocused()
    await find.focus()
    await page.keyboard.press('Enter')
    await expect(heading(page)).toHaveText('Overflow menu')
    await expect(heading(page)).toBeFocused()
  })

  test('the skip link passes the navigation and keeps the page', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default.')
    await page.goto('/#/components/badge')
    await expect(heading(page)).toHaveText('Badge')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page).toHaveURL(/#\/components\/badge$/)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Open sandbox' })).toBeFocused()
  })
})

test.describe('the drawer', () => {
  test.skip(({ isMobile }) => !isMobile)

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`moves focus to the page the reader picks, with motion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto('/#/components/table')
      await toggle(page).tap()
      const row = drawer(page).locator('a[aria-current]')
      await expect(row).toHaveText('Table')
      await expect(row).toBeInViewport({ ratio: 1 })
      await drawer(page).getByRole('link', { name: 'Tabs' }).tap()
      await expect(drawer(page)).toBeHidden()
      await expect(heading(page)).toHaveText('Tabs')
      await expect(heading(page)).toBeFocused()
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      await expect(toggle(page)).toHaveText('Components: Tabs')
    })
  }

  test('gives focus back when it closes without a choice', async ({ page }) => {
    await page.goto('/')
    await toggle(page).tap()
    await expect(drawer(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer(page)).toBeHidden()
    await expect(toggle(page)).toBeFocused()
  })

  test('closes on Back', async ({ page }) => {
    await page.goto('/#/components/badge')
    await page.goto('/#/components/table')
    await expect(heading(page)).toHaveText('Table')
    await toggle(page).tap()
    await expect(drawer(page)).toBeVisible()
    await page.goBack()
    await expect(drawer(page)).toBeHidden()
    await expect(heading(page)).toHaveText('Badge')
    await expect(heading(page)).toBeFocused()
  })
})
