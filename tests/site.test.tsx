// @vitest-environment happy-dom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CodeBlock, SearchField } from '../src/index.js'
import { SITE_PROJECTS, SiteAppearancePicker, SiteHeader, SiteNav, SkipLink, useSiteAppearance } from '../src/site/index.js'

let url = 0
/** A new address for each test, because the page asks for each list once. */
const nextUrl = () => `https://example.test/projects-${url += 1}.json`
const answer = (body: unknown, status = 200) => vi.fn(() => Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })))
const projectLinks = () => within(screen.getByRole('navigation', { name: 'Projects', hidden: true })).getAllByRole('link', { hidden: true })
const current = () => projectLinks().filter(link => link.getAttribute('aria-current') === 'page').map(link => link.textContent)
const names = () => projectLinks().map(link => link.textContent)
const project = (id: string, label: string) => ({ id, label, href: `https://filipgutica.github.io/${id}/`, repository: `https://github.com/filipgutica/${id}` })
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)) })

/** Node has a `localStorage` of its own, which hides the test page's. */
const storage = () => {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', storage())
  delete document.documentElement.dataset.theme
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('SiteHeader project menu', () => {
  const list = [project('annoterm', 'annoterm'), project('wtree', 'wtree'), project('devps', 'devps'), project('pluginbench', 'PluginBench'), project('workbench', 'Workbench'), project('filip-stack', 'Filip Stack')]
  const last = project('design-system', 'Design system')

  it('keeps React UI current, between Filip Stack and Design system, when the shared list is older', async () => {
    vi.stubGlobal('fetch', answer([...list, last, project('new', 'New site')]))
    render(<SiteHeader project="react-ui" projectsUrl={nextUrl()} />)
    await settle()
    expect(names().slice(-4)).toEqual(['Filip Stack', 'React UI', 'Design system', 'New site'])
    expect(current()).toEqual(['React UI'])
  })

  it('shows React UI once when the shared list has it', async () => {
    vi.stubGlobal('fetch', answer([...list, project('react-ui', 'React UI'), last, project('new', 'New site')]))
    render(<SiteHeader project="react-ui" projectsUrl={nextUrl()} />)
    await settle()
    expect(names().slice(-4)).toEqual(['Filip Stack', 'React UI', 'Design system', 'New site'])
    expect(current()).toEqual(['React UI'])
  })

  it.each([
    ['is missing', () => answer('Not found', 404)],
    ['is not JSON', () => answer('<html>')],
    ['is empty', () => answer([])],
    ['cannot load', () => vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))],
  ])('keeps the built-in list when the shared list %s', async (_name, fetcher) => {
    vi.stubGlobal('fetch', fetcher())
    render(<SiteHeader project="react-ui" projectsUrl={nextUrl()} />)
    await settle()
    expect(names()).toEqual(SITE_PROJECTS.map(({ label }) => label))
    expect(current()).toEqual(['React UI'])
  })

  it('drops an entry whose link is not https', async () => {
    vi.stubGlobal('fetch', answer([...list, { ...last, href: 'javascript:alert(1)' }]))
    render(<SiteHeader project="filip-stack" projectsUrl={nextUrl()} />)
    await settle()
    expect(names()).toEqual(list.map(({ label }) => label))
  })

  it('requests nothing when projectsUrl is null', async () => {
    const fetcher = answer([last])
    vi.stubGlobal('fetch', fetcher)
    render(<SiteHeader project="react-ui" projectsUrl={null} />)
    await settle()
    expect(fetcher).not.toHaveBeenCalled()
    expect(names()).toHaveLength(SITE_PROJECTS.length)
  })
})

describe('appearance', () => {
  const Picker = () => {
    const { choice, chooseAppearance } = useSiteAppearance()
    return <SiteAppearancePicker value={choice} onValueChange={chooseAppearance} />
  }

  it('shares the family key, and System removes data-theme', async () => {
    localStorage.setItem('tool-site-theme', 'dark')
    render(<Picker />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    await userEvent.click(screen.getByRole('button', { name: 'Light theme' }))
    expect(localStorage.getItem('tool-site-theme')).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    await userEvent.click(screen.getByRole('button', { name: 'System theme' }))
    expect(localStorage.getItem('tool-site-theme')).toBe('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('keeps what the boot script applied while a server-rendered page hydrates', async () => {
    localStorage.setItem('tool-site-theme', 'dark')
    const root = document.body.appendChild(document.createElement('div'))
    root.innerHTML = renderToString(<Picker />)
    document.documentElement.dataset.theme = 'dark'
    const before: (string | null)[] = []
    const observer = new MutationObserver((records) => { before.push(...records.map(({ oldValue }) => oldValue)) })
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'], attributeOldValue: true })
    render(<Picker />, { container: root, hydrate: true })
    await settle()
    observer.disconnect()
    // A null here means that the attribute was gone before it came back.
    expect(before).not.toContain(null)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Dark theme' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('lasts for the visit when storage is blocked', async () => {
    const blocked = () => { throw new Error('blocked') }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    render(<Picker />)
    await userEvent.click(screen.getByRole('button', { name: 'Dark theme' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Dark theme' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('SiteNav', () => {
  const groups = [
    { items: [{ label: 'Introduction', href: '#/' }] },
    { label: 'Actions', items: [{ label: 'Button', href: '#/button', current: true, terms: 'cta' }, { label: 'Overflow menu', href: '#/menu' }] },
  ]
  const rows = () => screen.queryAllByRole('link').map(link => link.textContent)

  it('filters by name, group, and other terms, and says when nothing matches', async () => {
    render(<SiteNav label="Components" groups={groups} find={{ label: 'Find a component', noun: 'component' }} />)
    const field = screen.getByRole('searchbox', { name: 'Find a component' })
    await userEvent.type(field, 'cta')
    expect(rows()).toEqual(['Button'])
    await userEvent.clear(field)
    await userEvent.type(field, 'actions menu')
    expect(rows()).toEqual(['Overflow menu'])
    await userEvent.type(field, 'x')
    expect(rows()).toEqual([])
    expect(screen.getByText(/No component matches/).textContent).toBe('No component matches actions menux.')
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(rows()).toHaveLength(3)
    expect(document.activeElement).toBe(field)
  })

  it('focuses Find with /, unless the reader is typing or turned the key off', async () => {
    render(<><input aria-label="Other" /><SiteNav label="Components" groups={groups} find={{ label: 'Find a component' }} /></>)
    const field = screen.getByRole('searchbox', { name: 'Find a component' })
    const other = screen.getByRole('textbox', { name: 'Other' })
    await userEvent.type(other, '/')
    expect(other).toHaveProperty('value', '/')
    expect(document.activeElement).toBe(other)
    other.blur()
    await userEvent.keyboard('/')
    expect(document.activeElement).toBe(field)
    expect(field).toHaveProperty('value', '')
    await userEvent.click(screen.getByRole('switch', { name: 'Single-key shortcuts' }))
    expect(localStorage.getItem('tool-site-shortcuts')).toBe('off')
    expect(field.getAttribute('aria-keyshortcuts')).toBeNull()
    act(() => { (document.activeElement as HTMLElement).blur() })
    await userEvent.keyboard('/')
    expect(document.activeElement).not.toBe(field)
  })
})

describe('a SiteNav group with the name of the navigation', () => {
  const nav = <SiteNav label="Components" groups={[{ label: 'Components', items: [{ label: 'Button', href: '#/button' }] }, { label: 'Guides', items: [{ label: 'Start', href: '#/start' }] }]} />

  it('shows the name once in the drawer, and keeps it on the group', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    render(nav)
    await userEvent.click(screen.getByRole('button', { name: 'Components' }))
    const drawer = within(screen.getByRole('dialog', { name: 'Components' }))
    expect(drawer.getAllByText('Components').map(({ tagName }) => tagName)).toEqual(['H2'])
    expect(within(drawer.getByRole('group', { name: 'Components' })).getByRole('link').textContent).toBe('Button')
    expect(drawer.getByText('Guides')).toBeTruthy()
  })

  it('shows its heading in the column', () => {
    render(nav)
    expect(screen.getByRole('group', { name: 'Components' }).firstElementChild!.textContent).toBe('Components')
  })
})

describe('SkipLink', () => {
  it('moves focus and leaves the address alone', async () => {
    location.hash = '#/components/button'
    render(<><SkipLink /><main id="main">Page</main></>)
    await userEvent.click(screen.getByRole('link', { name: 'Skip to content' }))
    expect(document.activeElement).toBe(screen.getByRole('main'))
    expect(location.hash).toBe('#/components/button')
  })
})

describe('SearchField', () => {
  it('names its shortcut for a screen reader only when it has one', () => {
    render(<><SearchField label="With" shortcut="/" /><SearchField label="Without" /></>)
    expect(screen.getByRole('searchbox', { name: 'With' }).getAttribute('aria-keyshortcuts')).toBe('/')
    expect(screen.getByRole('searchbox', { name: 'Without' }).hasAttribute('aria-keyshortcuts')).toBe(false)
  })
})

describe('CodeBlock', () => {
  const code = 'const a = 1\r\n\tconst b = "<é>"\n'

  it('copies the source exactly, and shows the same text once it is coloured', async () => {
    const user = userEvent.setup()
    const { container } = render(<CodeBlock language="ts" code={code} />)
    await vi.waitFor(() => { expect(container.querySelector('code [style]')).not.toBeNull() })
    expect(container.querySelector('code')!.textContent).toBe(code)
    await user.click(screen.getByRole('button', { name: 'Copy code' }))
    expect(await navigator.clipboard.readText()).toBe(code)
    expect(screen.getByRole('status').textContent).toBe('Code copied.')
  })

  it('says so when it cannot copy', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    render(<CodeBlock language="ts" code={code} />)
    await user.click(screen.getByRole('button', { name: 'Copy code' }))
    expect(screen.getByRole('status').textContent).toBe('Could not copy. Select the code to copy it.')
  })

  it('keeps an unknown language plain, with its text whole', () => {
    expect(renderToString(<CodeBlock language="constructor" code={'<a>\n&'} />)).toContain('&lt;a&gt;')
  })
})

// WebKit gives everything no size while a stylesheet loads. A read there forces a layout, and WebKit warns of a resize loop.
it('header links with no width read no layout, also when only a link resizes', () => {
  let deliver: ResizeObserverCallback = () => {}
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { deliver = callback }
    observe() {}
    disconnect() {}
  })
  render(<SiteHeader project="filip-stack" projectsUrl={null} links={[{ label: 'Docs', href: '/docs' }]} />)
  const [strip, link] = [screen.getByRole('navigation', { name: 'Site links' }), screen.getByRole('link', { name: 'Docs' })]
  const read = vi.spyOn(strip, 'clientWidth', 'get')
  const report = (target: Element, width: number) => deliver([{ target, contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver)
  report(strip, 0)
  report(link, 38)
  expect(read).not.toHaveBeenCalled()
  report(strip, 75)
  expect(read).toHaveBeenCalled()
  vi.unstubAllGlobals()
})
