import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import { SITE_PROJECTS } from '../src/site/projects.js'

// The docs' project page, whose navigation holds the site's pages, and the same page with its own sections there.
const docs = 'http://127.0.0.1:5186'
const site = `${docs}/project-site.html`
const onePage = 'http://127.0.0.1:5185/one-page.html'
const layouts = [['pages and contents', site], ['sections', onePage]] as const
/** The page's scroll-padding-top. */
const INSET = 24

const problems = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const seen: string[] = []
  problems.set(page, seen)
  // A policy violation and a failed hydration are console errors too.
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) seen.push(message.text()) })
  page.on('pageerror', error => seen.push(error.message))
  await page.route('https://filipgutica.github.io/react-ui/projects.json', route => route.fulfill({ json: SITE_PROJECTS, headers: { 'Access-Control-Allow-Origin': '*' } }))
})
test.afterEach(({ page }) => { expect(problems.get(page)).toEqual([]) })

const box = async (locator: Locator) => (await locator.boundingBox())!
const wide = (page: Page, height = 800) => page.setViewportSize({ width: 1440, height })
const contents = (page: Page) => page.getByRole('navigation', { name: 'On this page' })
const section = (page: Page) => contents(page).locator('a[aria-current="location"]')
const terminal = (page: Page) => page.locator('[role="tabpanel"]:not([hidden]) .fg-capture__screen')
const fullSize = (page: Page) => page.getByRole('button', { name: /capture at full size$/ })
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
const scrollTo = (page: Page, id: string) => page.evaluate((target) => { document.getElementById(target)!.scrollIntoView({ behavior: 'instant' }) }, id)
const expectAtTop = (locator: Locator) => expect.poll(async () => Math.abs((await box(locator)).y - INSET)).toBeLessThan(2)

test('the docs publish the list that every project menu loads', async ({ request }) => {
  const response = await request.get(`${docs}/projects.json`)
  expect(response.headers()['content-type']).toContain('application/json')
  expect(await response.json()).toEqual(SITE_PROJECTS)
})

for (const [name, url] of layouts) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`a page with ${name} is accessible and fits every width in ${colorScheme}`, async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'One engine is enough to check names, roles, and contrast.')
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto(url)
      for (const width of [1280, 800, 390, 320]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(fullSize(page)).toBeVisible()
        const check = async () => {
          const { violations } = await new AxeBuilder({ page }).analyze()
          expect.soft(violations.map(({ id, nodes }) => [width, id, nodes.map(({ target }) => target)])).toEqual([])
        }
        await check()
        expect.soft(await fits(page), `${width}px`).toBe(true)
        if (width !== 390) continue
        await page.locator('.fg-site-rail__toggle').click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await check()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toBeHidden()
      }
    })
  }
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  for (const [name, url] of layouts) {
    test(`a page with ${name} shows all of its content and no dead control`, async ({ page }) => {
      for (const width of [1280, 801, 800, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(url)
        for (const id of ['list', 'clean', 'pick']) await expect(page.locator(`#frame-${id} .term`)).toBeVisible()
        for (const role of ['button', 'tab', 'switch', 'searchbox'] as const) await expect(page.getByRole(role)).toHaveCount(0)
        await expect(page.getByRole('group', { name: 'Color theme' })).toHaveCount(0)
        await expect(page.getByText('brew install')).toBeVisible()
        const menu = page.locator('.fg-site-rail__menu > summary')
        const rail = page.getByRole('complementary').getByRole('navigation')
        if (width <= 800) {
          await expect(rail).toBeHidden()
          expect((await box(menu)).height).toBeGreaterThanOrEqual(44)
          await menu.click()
        } else await expect(menu).toBeHidden()
        await expect(rail).toBeVisible()
        expect(await fits(page), `${width}px`).toBe(true)
      }
    })
  }

  for (const width of [1280, 390]) {
    test(`Copy leaves no empty column or gap at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(site)
      expect(await page.evaluate(() => matchMedia('(scripting: none)').matches)).toBe(true)
      const block = page.locator('.fg-code-block')
      /** The room beside the code at the start and the end, inside the frame. */
      const sides = () => block.evaluate((element) => {
        const [frame, code] = [element, element.querySelector('pre')!].map(part => part.getBoundingClientRect())
        return [code!.left - frame!.left, frame!.right - code!.right].map(Math.round)
      })
      const variant = (name: string) => block.evaluate((element: HTMLElement, value) => { element.dataset.variant = value }, name)
      for (const name of ['compact', 'embedded']) {
        await variant(name)
        const [start, end] = await sides()
        expect(end, name).toBe(start)
      }
      // An app's own action, such as a link, works without a script and keeps its place.
      await block.locator('.fg-code-block__actions').evaluate((element) => { element.insertAdjacentHTML('afterbegin', '<a href="#install">Source</a>') })
      for (const name of ['compact', 'embedded']) {
        await variant(name)
        await expect(block.getByRole('link', { name: 'Source' })).toBeVisible()
        const [start, end] = await sides()
        expect(end, name).toBeGreaterThan(start!)
      }

      const list = page.locator('.fg-command-list').first()
      const cells = list.locator('tr > *').filter({ visible: true })
      expect(await cells.evaluateAll(all => all.filter(cell => !cell.textContent).length)).toBe(0)
      // The last cell of each row reaches the end of the row.
      expect(await list.locator('tbody tr').evaluateAll(rows => rows.map((row) => {
        const last = [...row.children].filter(cell => cell.getClientRects().length > 0).at(-1)!
        return Math.round(row.getBoundingClientRect().right - last.getBoundingClientRect().right)
      }))).toEqual([0, 0])
    })
  }

  test('"On this page" is beside a wide page, and a closed menu after the first on a phone', async ({ page }) => {
    await wide(page)
    await page.goto(site)
    await expect(contents(page).getByRole('link')).toHaveCount(6)
    expect((await box(contents(page))).x).toBeGreaterThan((await box(page.getByRole('main'))).x)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(contents(page)).toBeHidden()
    await expect(page.locator('.fg-site-docs summary.fg-button:visible')).toHaveText(['Documentation: Project page', 'On this page'])
    await page.locator('.fg-site-contents summary').click()
    await contents(page).getByRole('link', { name: 'Keys' }).click()
    await expect(page).toHaveURL(/#keys$/)
    await expect(page.getByRole('heading', { name: 'Keys' })).toBeInViewport()
  })

  test('the project menu opens', async ({ page }) => {
    await page.goto(site)
    await page.locator('.fg-site-projects > summary').click()
    await expect(page.getByRole('navigation', { name: 'Projects' }).getByRole('link')).toHaveText(SITE_PROJECTS.map(({ label }) => label))
  })
})

/** Keeps the page as the server drew it until the returned function runs. */
const holdScripts = async (page: Page) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/assets/*.js', async (route) => {
    await held
    await route.continue()
  })
  return release
}

test('nothing above the captures moves when the page hydrates', async ({ page }) => {
  const release = await holdScripts(page)
  await wide(page)
  await page.goto(site, { waitUntil: 'commit' })
  await expect(page.locator('#frame-pick')).toBeVisible()
  // Not document.fonts.ready: in WebKit it waits for the scripts too.
  await page.waitForFunction(() => document.fonts.size > 0 && [...document.fonts].every(font => font.status !== 'loading'))
  const places = () => Promise.all([
    page.locator('.fg-site-header__links'), page.locator('.fg-site-hero .fg-code-block__pre'), page.locator('.fg-site-facts'), page.locator('.fg-capture'),
    page.getByRole('complementary').getByRole('link', { name: 'Project page' }), contents(page),
  ].map(async (locator) => {
    const { x, y, width } = await box(locator)
    return [x, y, width].map(Math.round)
  }))
  const before = await places()
  release()
  await expect(fullSize(page)).toBeVisible()
  expect(await places()).toEqual(before)
})

test('a phone never shows the "On this page" menu that the drawer replaces, so main stays in place', async ({ page }) => {
  const release = await holdScripts(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site, { waitUntil: 'commit' })
  await expect(page.locator('#frame-pick')).toBeVisible()
  const top = async () => (await box(page.getByRole('main'))).y
  const before = await top()
  await expect(page.locator('.fg-site-contents')).toBeHidden()
  release()
  await expect(page.locator('.fg-site-rail__toggle')).toBeVisible()
  await expect(page.locator('.fg-site-contents')).toHaveCount(0)
  expect(await top()).toBe(before)
})

test('focus in "On this page" moves to the drawer\'s button when the page gets narrow', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no wide window to narrow.')
  await wide(page)
  await page.goto(site)
  await expect(fullSize(page)).toBeVisible()
  await contents(page).getByRole('link', { name: 'Keys' }).focus()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.fg-site-rail__toggle')).toBeFocused()
})

test('focus moves to the drawer\'s button also when the browser hides "On this page" first', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no wide window to narrow.')
  // On a busy page React hears of the new width after the narrow styles apply, which drops the focus.
  await page.addInitScript(() => {
    const listen = MediaQueryList.prototype.addEventListener
    MediaQueryList.prototype.addEventListener = function (type: string, listener: unknown) {
      listen.call(this, type, (event: Event) => { setTimeout(() => { (listener as (event: Event) => void)(event) }, 200) })
    }
  })
  await wide(page)
  await page.goto(site)
  await expect(fullSize(page)).toBeVisible()
  await contents(page).getByRole('link', { name: 'Keys' }).focus()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.fg-site-rail__toggle')).toBeFocused()
})

test('focus stays where the reader put it after "On this page" hides', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no wide window to narrow.')
  await wide(page)
  await page.goto(site)
  await expect(fullSize(page)).toBeVisible()
  await contents(page).getByRole('link', { name: 'Keys' }).focus()
  await page.setViewportSize({ width: 1000, height: 800 })
  await expect(contents(page)).toBeHidden()
  const body = page.locator('body')
  await expect(body).toBeFocused()
  const toggle = page.locator('.fg-site-rail__toggle')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(toggle).toBeVisible()
  await expect(body).toBeFocused()
  await wide(page)
  await expect(toggle).toHaveCount(0)
  await expect(body).toBeFocused()
})

test('a navigation button keeps its padding when its label wraps', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site)
  const button = page.locator('.fg-site-rail__toggle')
  await expect(button).toHaveText('Documentation: Project page')
  const { lines, above, below } = await button.evaluate((element) => {
    const text = element.firstChild as Text
    text.data = 'Documentation: Compare two versions of a file'
    const range = document.createRange()
    range.selectNodeContents(text)
    const [label, frame] = [range.getBoundingClientRect(), element.getBoundingClientRect()]
    return { lines: range.getClientRects().length, above: label.top - frame.top, below: frame.bottom - label.bottom }
  })
  expect(lines).toBe(2)
  expect(above).toBeGreaterThanOrEqual(8)
  expect(below).toBeGreaterThanOrEqual(8)
})

test.describe('captures', () => {
  test('a deep link opens its capture at the top of the window', async ({ page }) => {
    await page.goto(`${site}#frame-pick`)
    await expect(page.getByRole('tab', { name: 'Pick' })).toHaveAttribute('aria-selected', 'true')
    await expectAtTop(page.locator('#frame-pick'))
    await page.evaluate(() => { location.hash = '#frame-clean' })
    await expect(page.locator('#frame-clean')).toBeVisible()
    await expect(page.locator('#frame-pick')).toBeHidden()
    await expectAtTop(page.locator('#frame-clean'))
  })

  test('a deep link past the captures still lands on its section', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 })
    await page.goto(`${site}#commands`)
    await expect(fullSize(page)).toBeAttached()
    await expectAtTop(page.locator('#commands'))
  })

  test('the arrow keys change the capture', async ({ page }) => {
    await page.goto(site)
    await page.getByRole('tab', { name: 'List' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Clean' })).toBeFocused()
    await expect(page.locator('#frame-clean')).toBeVisible()
  })

  test('a capture shrinks to fit while it is readable, and scrolls below that', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 800 })
    await page.goto(site)
    const sizes = () => terminal(page).evaluate((element) => {
      const text = element.firstElementChild as HTMLElement
      return { room: element.clientWidth, full: text.offsetWidth, width: text.getBoundingClientRect().width, slack: element.clientHeight - text.getBoundingClientRect().height }
    })
    await expect(terminal(page)).toHaveAttribute('data-fit')
    await expect.poll(async () => Math.abs((await sizes()).slack)).toBeLessThan(2)
    const shrunk = await sizes()
    expect(shrunk.full).toBeGreaterThan(shrunk.room)
    expect(shrunk.width).toBeLessThanOrEqual(shrunk.room + 1)
    await expect(terminal(page)).not.toHaveAttribute('tabindex')
    await page.setViewportSize({ width: 320, height: 800 })
    await expect(terminal(page)).toHaveAttribute('tabindex', '0')
    const scrolls = await sizes()
    expect(scrolls.width).toBeGreaterThan(scrolls.room)
    // The pointer reaches the text, and not the larger Full size target over it.
    expect(await terminal(page).evaluate((element) => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' })
      const { left, top } = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(left + 40, top + 40))
    })).toBe(true)
    await terminal(page).focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => terminal(page).evaluate(element => element.scrollLeft)).toBeGreaterThan(0)
  })

  for (const width of [1280, 390, 320]) {
    test(`Full size shows the capture in the page's own colours and gives focus back at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.setViewportSize({ width, height: 800 })
      await page.goto(site)
      const viewer = page.getByRole('dialog', { name: 'List capture' })
      await fullSize(page).click()
      await expect(viewer).toBeVisible()
      const { x, width: room } = await box(viewer)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + room).toBeLessThanOrEqual(width)
      expect(await viewer.locator('.term').evaluate(element => getComputedStyle(element).transform)).toBe('none')
      // The panel's palette is for a dark plate, and the dialog is light.
      const color = (locator: Locator) => locator.evaluate(element => getComputedStyle(element).color)
      expect(await color(viewer.getByRole('heading'))).toBe(await color(page.locator('h1')))
      await page.keyboard.press('Escape')
      await expect(viewer).toBeHidden()
      await expect(fullSize(page)).toBeFocused()
      // The capture itself is a larger target, unless it scrolls.
      if (width === 1280) await page.locator('.fg-capture__expand').filter({ visible: true }).click()
      else await fullSize(page).click()
      await viewer.getByRole('button', { name: 'Close' }).click()
      await expect(viewer).toBeHidden()
      await expect(fullSize(page)).toBeFocused()
    })
  }

  test('a site sets its own palette on the root', async ({ page }) => {
    await page.goto(site)
    const colors = () => terminal(page).evaluate(element => [getComputedStyle(element).backgroundColor, getComputedStyle(element.querySelector('.tf2')!).color])
    const own = ['rgb(1, 2, 3)', 'rgb(4, 5, 6)']
    expect(await colors()).not.toEqual(own)
    await page.evaluate(([background, green]) => {
      document.documentElement.style.setProperty('--site-capture-bg', background!)
      document.documentElement.style.setProperty('--t2', green!)
    }, own)
    expect(await colors()).toEqual(own)
  })
})

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`the skip link scrolls to the start of main and keeps the address, with motion ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.goto(`${site}#keys`)
    await expect(fullSize(page)).toBeAttached()
    await expectAtTop(page.locator('#keys'))
    if (reducedMotion === 'reduce') await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'smooth' })
    await page.getByRole('link', { name: 'Skip to content' }).focus()
    // Reads the place in the same task as the click, so a glide has not moved yet.
    const top = await page.getByRole('link', { name: 'Skip to content' }).evaluate((link: HTMLElement) => {
      link.click()
      return document.querySelector('main')!.getBoundingClientRect().top
    })
    if (reducedMotion === 'reduce') expect(Math.abs(top - INSET)).toBeLessThan(2)
    else expect(top).toBeLessThan(0)
    await expectAtTop(page.getByRole('main'))
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page).toHaveURL(/#keys$/)
  })
}

test('focus on the static menu moves to the drawer\'s button when the page hydrates', async ({ page }) => {
  const release = await holdScripts(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(site, { waitUntil: 'commit' })
  await page.locator('.fg-site-rail__menu > summary').focus()
  release()
  await expect(page.locator('.fg-site-rail__toggle')).toBeFocused()
})

test('focus in the navigation crosses the phone breakpoint both ways, and focus elsewhere stays', async ({ page }) => {
  const narrow = () => page.setViewportSize({ width: 390, height: 844 })
  const toggle = page.locator('.fg-site-rail__toggle')
  const first = page.getByRole('complementary').getByRole('link').first()
  await narrow()
  await page.goto(site)
  await toggle.focus()
  await wide(page)
  await expect(first).toBeFocused()
  await narrow()
  await expect(toggle).toBeFocused()
  await toggle.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await wide(page)
  // The drawer has the same links and field, so wait until the page has seen its new width.
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(first).toBeFocused()
  // With no match there is no row to take focus.
  const field = page.getByRole('searchbox')
  await narrow()
  await toggle.press('Enter')
  await expect(page.getByRole('dialog').locator('a:focus')).toBeVisible()
  await field.fill('nothing')
  await wide(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(field).toBeFocused()
  const copy = page.getByRole('button', { name: 'Copy demo list' })
  await copy.focus()
  await narrow()
  await expect(toggle).toBeVisible()
  await expect(copy).toBeFocused()
})

test.describe('"On this page"', () => {
  test.skip(({ isMobile }) => isMobile)

  test('stays beside main at the scroll offset, and marks the section with a pip', async ({ page }) => {
    await wide(page, 500)
    await page.goto(site)
    const main = await box(page.getByRole('main'))
    expect((await box(contents(page))).x).toBeGreaterThanOrEqual(main.x + main.width)
    await expect(section(page)).toHaveText('Install')
    await scrollTo(page, 'commands')
    await expect(section(page)).toHaveText('Commands')
    expect((await box(contents(page))).y).toBeCloseTo(INSET, 0)
    await expect.poll(() => section(page).evaluate(row => [getComputedStyle(row, '::before').width, getComputedStyle(row).backgroundColor])).toEqual(['3px', 'rgba(0, 0, 0, 0)'])
    const current = page.getByRole('navigation', { name: 'Documentation' }).locator('[aria-current]')
    await expect(current).toHaveText('Project page')
    await expect(current).toHaveAttribute('aria-current', 'page')
  })

  test('scrolls its own rows in a short window, and leaves them alone under the pointer', async ({ page }) => {
    await wide(page, 200)
    await page.goto(site)
    const rows = page.locator('.fg-site-contents__beside .fg-site-contents__rows')
    const inView = async () => {
      const [list, row] = [await box(rows), await box(section(page))]
      return row.y >= list.y - 1 && row.y + row.height <= list.y + list.height + 1
    }
    await scrollTo(page, 'keys')
    await expect(section(page)).toHaveText('Keys')
    await expect.poll(inView).toBe(true)
    await rows.hover()
    await rows.evaluate((element) => { element.scrollTop = 0 })
    await scrollTo(page, 'commands')
    await expect(section(page)).toHaveText('Commands')
    expect(await rows.evaluate(element => element.scrollTop)).toBe(0)
    expect(await inView()).toBe(false)
    await page.mouse.move(600, 100)
    await expect.poll(inView).toBe(true)
  })

  test('has the current row in view when it moves from above main to beside it', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 200 })
    await page.goto(site)
    await scrollTo(page, 'keys')
    await expect(page.locator('.fg-site-contents summary')).toHaveText('On this page: Keys')
    await wide(page, 200)
    await expect(section(page)).toHaveText('Keys')
    await expect(section(page)).toBeInViewport({ ratio: 0.9 })
  })

  test('is a closed menu above main when the page, and not the window, is narrow', async ({ page }) => {
    await wide(page)
    await page.goto(site)
    const summary = page.locator('.fg-site-contents summary')
    await expect(summary).toBeHidden()
    await page.locator('.fg-site-docs').evaluate((element: HTMLElement) => { element.style.maxWidth = '1000px' })
    await expect(summary).toHaveText('On this page: Install')
    await expect(contents(page)).toBeHidden()
    const [menu, main, rail] = [await box(summary), await box(page.getByRole('main')), await box(page.getByRole('complementary'))]
    expect(menu.y + menu.height).toBeLessThanOrEqual(main.y)
    expect(menu.x).toBeGreaterThan(rail.x + rail.width)
    await summary.click()
    await expect(section(page)).toHaveText('Install')
  })
})

test.describe('the drawer', () => {
  test.skip(({ isMobile }) => !isMobile)
  const toggle = (page: Page) => page.getByRole('button', { name: 'Documentation: Project page' })
  const drawer = (page: Page) => page.getByRole('dialog', { name: 'Documentation' })

  test('has the sections first, and a picked section takes focus', async ({ page }) => {
    await page.goto(site)
    await toggle(page).tap()
    await expect(page.locator('.fg-site-contents')).toHaveCount(0)
    await expect(drawer(page).getByRole('navigation')).toHaveText([/^On this page/, /^Documentation/])
    await drawer(page).getByRole('link', { name: 'Commands' }).tap()
    await expect(drawer(page)).toBeHidden()
    await expect(page.locator('#commands')).toBeFocused()
  })

  test('hides the sections while Find has a query, and a key then opens it on a row that shows', async ({ page }) => {
    await page.goto(site)
    await toggle(page).tap()
    await drawer(page).getByRole('searchbox').fill('project')
    await expect(contents(page)).toHaveCount(0)
    await drawer(page).getByRole('button', { name: 'Close' }).tap()
    await expect(toggle(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(drawer(page).getByRole('link', { name: 'Project page' })).toBeFocused()
  })
})

test.describe('the page classes', () => {
  test('the column stays in view beside main and stops at the footer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 240 })
    await page.goto(onePage)
    const rows = contents(page)
    expect(await rows.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true)
    await scrollTo(page, 'keys')
    await expect(rows.locator('[aria-current]')).toHaveText('Keys')
    await expect(rows.locator('[aria-current]')).toBeInViewport({ ratio: 1 })
    await page.evaluate(() => { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }) })
    const content = await box(page.locator('.fg-site-rail__content'))
    expect(content.y + content.height).toBeLessThanOrEqual((await box(page.getByRole('contentinfo'))).y + 1)
  })

  test('the header, the column, main, and the footer share their edges', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 800 })
    await page.goto(onePage)
    const header = await box(page.getByRole('banner'))
    const main = await box(page.getByRole('main'))
    const footer = await box(page.getByRole('contentinfo'))
    expect((await box(page.getByRole('complementary'))).x).toBeCloseTo(header.x, 0)
    expect(main.x + main.width).toBeCloseTo(header.x + header.width, 0)
    expect([footer.x, footer.width]).toEqual([header.x, header.width])
  })

  test('the hero has two columns from 1024px', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 })
    await page.goto(onePage)
    const top = async (name: string) => (await box(page.locator(`.fg-site-hero__${name}`))).y
    expect(await top('aside')).toBeCloseTo(await top('lede'), 0)
    await page.setViewportSize({ width: 1023, height: 800 })
    expect(await top('aside')).toBeGreaterThan(await top('lede'))
  })

  test('hidden outranks the page\'s own display', async ({ page }) => {
    await page.goto(onePage)
    // The page's own stylesheet makes each section a grid.
    const last = page.locator('main > section').last()
    await expect(last).toHaveCSS('display', 'grid')
    await last.evaluate((element: HTMLElement) => { element.hidden = true })
    await expect(last).toBeHidden()
  })

  test('links in facts have separate 44px targets on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto(onePage)
    const targets = await page.locator('.fg-site-facts a').evaluateAll(links => links.map((link) => {
      const { top, height } = link.getBoundingClientRect()
      const target = parseFloat(getComputedStyle(link, '::after').height)
      return { from: top + height / 2 - target / 2, to: top + height / 2 + target / 2 }
    }))
    expect(targets).toHaveLength(2)
    for (const { from, to } of targets) expect(to - from).toBeGreaterThanOrEqual(44)
    expect(targets[1]!.from).toBeGreaterThanOrEqual(targets[0]!.to - 0.5)
  })

  for (const [reducedMotion, behavior] of [['reduce', 'auto'], ['no-preference', 'smooth']] as const) {
    test(`in-page links are ${behavior} with motion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(onePage)
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', behavior)
    })
  }

  test('forced colors keep the pip', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors.')
    await page.emulateMedia({ forcedColors: 'active' })
    await wide(page)
    await page.goto(site)
    const [pip, highlight, border] = await section(page).evaluate((row) => {
      const probe = document.createElement('i')
      probe.style.forcedColorAdjust = 'none'
      probe.style.color = 'Highlight'
      document.body.append(probe)
      return [getComputedStyle(row, '::before').backgroundColor, getComputedStyle(probe).color, getComputedStyle(row).borderInlineStartWidth]
    })
    expect(pip).toBe(highlight)
    expect(border).toBe('0px')
  })
})
