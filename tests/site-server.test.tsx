// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CodeBlock } from '../src/index.js'
import { Capture, CommandList, SiteHeader, SiteNav } from '../src/site/index.js'

const items = [
  { id: 'read', label: 'Read', command: 'demo read', html: '<pre class="term">read screen</pre>' },
  { id: 'mark', label: 'Mark', html: '<pre class="term">mark screen</pre>' },
]
const capture = <Capture label="Steps" items={items} renderCaption={({ label }) => <p>About {label}</p>} />
const pages = [{ items: [{ label: 'Overview', href: '/' }, { label: 'Guide', href: '/guide/', current: true }] }]
const sections = [{ items: [{ label: 'Install', href: '#install' }, { label: 'Commands', href: '#commands' }] }]
const navigation = <SiteNav label="Documentation" groups={pages} contents={sections} find={{ label: 'Find a page' }} />
const parts: Record<string, ReactElement> = {
  Capture: capture,
  SiteNav: navigation,
  SiteHeader: <SiteHeader project="filip-stack" projectsUrl={null} links={[{ label: 'GitHub', href: '/github' }]} />,
  CommandList: <CommandList items={[{ command: 'demo read', description: 'Reads.' }]} />,
  CodeBlock: <CodeBlock language="sh" code="demo read" />,
}
const controls = 'button, input, [role="tab"], [role="switch"], [aria-haspopup]'

const serve = (element: ReactElement) => {
  const root = document.body.appendChild(document.createElement('div'))
  root.innerHTML = renderToString(element)
  return root
}

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
  history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

describe.each(Object.entries(parts))('%s from a server', (_name, element) => {
  it('shows no control that needs JavaScript, and writes no style attribute', () => {
    const root = serve(element)
    expect([...root.querySelectorAll(controls)].filter(control => !control.closest('.fg-needs-script'))).toEqual([])
    expect(root.querySelector('[style]')).toBeNull()
  })

  it('hydrates with no mismatch, also when the reader has opened its menus, and then shows every control', async () => {
    const root = serve(element)
    for (const menu of root.querySelectorAll('details')) menu.open = true
    const error = vi.spyOn(console, 'error')
    await act(async () => { render(element, { container: root, hydrate: true }) })
    expect(error).not.toHaveBeenCalled()
    expect(root.querySelector('.fg-needs-script')).toBeNull()
    expect(root.querySelector(controls)).not.toBeNull()
  })
})

it('a server lists every capture under its label, with its command and caption', () => {
  const root = serve(capture)
  expect([...root.querySelectorAll('figure')].map(({ id }) => id)).toEqual(['frame-read', 'frame-mark'])
  expect([...root.querySelectorAll('h3')].map(({ textContent }) => textContent)).toEqual(['Read', 'Mark'])
  expect(root.querySelector('#frame-read figcaption')!.textContent).toBe('demo readAbout Read')
  // It is not fitted yet, so a keyboard must be able to scroll it.
  expect(root.querySelector('#frame-read [role="region"]')!.getAttribute('tabindex')).toBe('0')
})

it('a server puts each list of links in a closed menu of its own, the pages first', () => {
  const root = serve(navigation)
  const menus = root.querySelectorAll('.fg-site-rail > details > summary, .fg-site-rail + .fg-site-contents > details > summary')
  expect([...menus].map(({ textContent }) => textContent)).toEqual(['Documentation: Guide', 'On this page'])
  expect(root.querySelector('details[open]')).toBeNull()
  const ids = [...root.querySelectorAll('[id]')].map(({ id }) => id)
  expect(new Set(ids).size).toBe(ids.length)
})

describe('Capture', () => {
  const shown = () => document.querySelector('[role="tabpanel"]:not([hidden]) figure')?.id
  const goTo = (hash: string) => {
    history.replaceState(null, '', hash)
    act(() => { window.dispatchEvent(new HashChangeEvent('hashchange')) })
  }

  it('shows the first capture, and reports the one that the reader picks', async () => {
    const onValueChange = vi.fn()
    render(<Capture label="Steps" items={items} onValueChange={onValueChange} />)
    expect(shown()).toBe('frame-read')
    await userEvent.click(screen.getByRole('tab', { name: 'Mark' }))
    expect(shown()).toBe('frame-mark')
    expect(onValueChange.mock.calls).toEqual([['mark']])
  })

  it('leaves the choice to an app that sets value', async () => {
    const onValueChange = vi.fn()
    render(<Capture label="Steps" items={items} value="read" onValueChange={onValueChange} />)
    await userEvent.click(screen.getByRole('tab', { name: 'Mark' }))
    expect(onValueChange).toHaveBeenCalledWith('mark')
    expect(shown()).toBe('frame-read')
  })

  it('opens the capture that the address names, on load and when it changes', () => {
    history.replaceState(null, '', '#shot-mark')
    const onValueChange = vi.fn()
    render(<Capture label="Steps" idPrefix="shot-" items={items} onValueChange={onValueChange} />)
    expect(shown()).toBe('shot-mark')
    goTo('#shot-read')
    expect(shown()).toBe('shot-read')
    // An address that names no capture, or that cannot be decoded, changes nothing.
    goTo('#other')
    goTo('#%')
    expect(onValueChange.mock.calls).toEqual([['mark'], ['read']])
  })

  it('leaves the terminal markup in place when the page around it draws again', () => {
    const { rerender } = render(<Capture label="Steps" items={items} />)
    const text = document.querySelector('#frame-read .term')
    rerender(<Capture label="Steps" items={items.map(item => ({ ...item }))} />)
    expect(document.querySelector('#frame-read .term')).toBe(text)
  })
})

it('CommandList draws a key in place of code, and still copies the command', async () => {
  const user = userEvent.setup()
  render(<CommandList items={[{ command: 'Enter' }]} renderCommand={({ command }) => <kbd>{command}</kbd>} />)
  expect(document.querySelector('.fg-command-list__command')!.innerHTML).toBe('<kbd>Enter</kbd>')
  await user.click(screen.getByRole('button', { name: 'Copy Enter' }))
  expect(await navigator.clipboard.readText()).toBe('Enter')
})
