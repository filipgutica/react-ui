// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { createRef, StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Button, CardTitle, Field, Progress, Slider, Surface, Switch, Tabs, TabsContent, TabsList, TabsTrigger, ToggleButton } from '@filipgutica/react-ui'

afterEach(cleanup)

describe('asChild', () => {
  it('draws the child with both sets of classes, styles, handlers, and refs, and the child\'s own props win', async () => {
    const order: string[] = []
    const outer = createRef<HTMLElement>()
    const inner = createRef<HTMLAnchorElement>()
    render(
      <Button asChild ref={outer as never} className="mine" style={{ color: 'red', margin: 1 }} title="outer" onClick={() => order.push('button')}>
        <a ref={inner} href="/home" className="link" style={{ color: 'blue' }} title="inner" onClick={(event) => { event.preventDefault(); order.push('link') }}>Home</a>
      </Button>,
    )
    const link = screen.getByRole('link', { name: 'Home' })
    expect(link.tagName).toBe('A')
    for (const name of ['fg-button', 'mine', 'link']) expect(link.classList.contains(name)).toBe(true)
    expect([link.style.color, link.style.margin, link.title]).toEqual(['blue', '1px', 'inner'])
    expect(link.hasAttribute('type')).toBe(false)
    await userEvent.click(link)
    expect(order).toEqual(['link', 'button'])
    expect(outer.current).toBe(link)
    expect(inner.current).toBe(link)
  })

  it('keeps a callback ref attached across renders', () => {
    const attach = vi.fn()
    const heading = createRef<HTMLHeadingElement>()
    const view = (title: string) => <CardTitle asChild ref={attach} title={title}><h2 ref={heading}>Title</h2></CardTitle>
    const { rerender } = render(view('one'))
    rerender(view('two'))
    expect(attach).toHaveBeenCalledTimes(1)
  })

  it('draws nothing for a child that is not an element', () => {
    const { container } = render(<Button asChild>{null}</Button>)
    expect(container.innerHTML).toBe('')
  })
})

describe('Tabs', () => {
  const Example = ({ children, ...props }: Partial<React.ComponentProps<typeof Tabs>>) => (
    <Tabs {...props}>
      <TabsList label="Views">
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b" disabled>B</TabsTrigger>
        <TabsTrigger value="c">C</TabsTrigger>
      </TabsList>
      <TabsContent value="a"><input aria-label="In A" /></TabsContent>
      <TabsContent value="b">Panel B</TabsContent>
      <TabsContent value="c">Panel C</TabsContent>
      {children}
    </Tabs>
  )
  const selected = () => screen.getAllByRole('tab').filter(tab => tab.getAttribute('aria-selected') === 'true').map(tab => tab.textContent)

  it('selects nothing and reports nothing until the reader chooses, without a default', async () => {
    const change = vi.fn()
    render(<StrictMode><Example onValueChange={change} /></StrictMode>)
    expect(selected()).toEqual([])
    expect(change).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('tab', { name: 'C' }))
    expect(selected()).toEqual(['C'])
    expect(change.mock.calls).toEqual([['c']])
  })

  it('selects with the arrow keys, passes a disabled tab, and wraps', async () => {
    render(<Example defaultValue="a" />)
    await userEvent.tab()
    expect(document.activeElement?.textContent).toBe('A')
    await userEvent.keyboard('{ArrowRight}')
    expect([document.activeElement?.textContent, ...selected()]).toEqual(['C', 'C'])
    await userEvent.keyboard('{ArrowRight}')
    expect(selected()).toEqual(['A'])
    await userEvent.keyboard('{End}')
    expect(selected()).toEqual(['C'])
    await userEvent.click(screen.getByRole('tab', { name: 'B' }))
    expect(selected()).toEqual(['C'])
  })

  it('gives the tab stop to the first tab that is on when none is selected', async () => {
    render(<Tabs><TabsList label="Views"><TabsTrigger value="a" disabled>A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList></Tabs>)
    await userEvent.tab()
    expect(document.activeElement?.textContent).toBe('B')
  })

  it('leaves the tab as it is when the app prevents a press, a focus, or a key', async () => {
    const change = vi.fn()
    const stop = (event: { preventDefault: () => void }) => event.preventDefault()
    render(
      <Tabs defaultValue="a" onValueChange={change}>
        <TabsList label="Views">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b" onMouseDown={stop} onFocus={stop}>B</TabsTrigger>
          <TabsTrigger value="c" asChild><button onMouseDown={stop} onFocus={stop} onKeyDown={stop}>C</button></TabsTrigger>
        </TabsList>
      </Tabs>,
    )
    await userEvent.click(screen.getByRole('tab', { name: 'B' }))
    await userEvent.click(screen.getByRole('tab', { name: 'C' }))
    screen.getByRole('tab', { name: 'A' }).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight} ')
    expect(document.activeElement?.textContent).toBe('C')
    expect(change).not.toHaveBeenCalled()
  })

  it('forgets a prevented press before the keyboard selects', async () => {
    render(<Tabs defaultValue="a" activationMode="manual"><TabsList label="Views"><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b" onMouseDown={event => event.preventDefault()}>B</TabsTrigger></TabsList></Tabs>)
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'B' }))
    screen.getByRole('tab', { name: 'B' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(selected()).toEqual(['B'])
  })

  it('selects a tab drawn as a link whose click the app prevents', () => {
    render(<Tabs defaultValue="a"><TabsList label="Views"><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b" asChild><a href="#b" onClick={event => event.preventDefault()}>B</a></TabsTrigger></TabsList></Tabs>)
    // Safari does not focus a pressed link, so only the click arrives.
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'B' }))
    fireEvent.click(screen.getByRole('tab', { name: 'B' }))
    expect(selected()).toEqual(['B'])
  })

  it('waits for Enter with manual activation', async () => {
    render(<Example defaultValue="a" activationMode="manual" />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect([document.activeElement?.textContent, ...selected()]).toEqual(['C', 'A'])
    await userEvent.keyboard('{Enter}')
    expect(selected()).toEqual(['C'])
  })

  it('links every tab to its panel, and draws the content of the open one only', () => {
    render(<Example defaultValue="a"><TabsContent value="d" forceMount>Always</TabsContent></Example>)
    for (const tab of screen.getAllByRole('tab')) {
      const panel = document.getElementById(tab.getAttribute('aria-controls')!)!
      expect(panel.getAttribute('role')).toBe('tabpanel')
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
      expect(panel.hidden).toBe(tab.textContent !== 'A')
      expect(tab.getAttribute('data-state')).toBe(tab.textContent === 'A' ? 'active' : 'inactive')
    }
    expect(screen.queryByText('Panel C')).toBeNull()
    expect(screen.getByText('Always')).toBeTruthy()
  })

  it('renders the selected tab and its panel on a server', () => {
    const html = renderToString(<Example defaultValue="c" />)
    expect(html).toContain('Panel C')
    expect(html).toMatch(/aria-selected="true"[^>]*>C</)
  })
})

describe('Switch and ToggleButton', () => {
  it('a switch reads out its description and the help of its field', () => {
    render(<Field label="Alerts" error="Pick one"><Switch description="By email" aria-describedby="more" /></Field>)
    const control = screen.getByRole('switch', { name: 'Alerts' })
    const ids = control.getAttribute('aria-describedby')!.split(' ')
    expect(ids[0]).toBe('more')
    expect(ids.slice(1).map(id => document.getElementById(id)?.textContent)).toEqual(['Pick one', 'By email'])
    expect(control.getAttribute('aria-invalid')).toBe('true')
  })

  it('stay as they are when the app prevents the click', async () => {
    const change = vi.fn()
    render(<><Switch aria-label="Alerts" onClick={event => event.preventDefault()} onCheckedChange={change} /><ToggleButton onClick={event => event.preventDefault()} onPressedChange={change}>Focus</ToggleButton></>)
    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(screen.getByRole('button'))
    expect(change).not.toHaveBeenCalled()
  })

  it('are native buttons that report one value and take a ref', async () => {
    const [checked, pressed] = [vi.fn(), vi.fn()]
    const ref = createRef<HTMLButtonElement>()
    render(<><Switch ref={ref} label="Alerts" onCheckedChange={checked} /><ToggleButton onPressedChange={pressed}>Focus</ToggleButton></>)
    const control = screen.getByRole('switch', { name: 'Alerts' })
    expect(control.tagName).toBe('BUTTON')
    expect(ref.current).toBe(control)
    expect(control.getAttribute('data-state')).toBe('unchecked')
    await userEvent.click(screen.getByText('Alerts'))
    expect(control.getAttribute('aria-checked')).toBe('true')
    expect(control.getAttribute('data-state')).toBe('checked')
    expect(checked.mock.calls).toEqual([[true]])
    const toggle = screen.getByRole('button', { name: 'Focus' })
    await userEvent.click(toggle)
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.getAttribute('data-state')).toBe('on')
    expect(pressed.mock.calls).toEqual([[true]])
  })

  it('leave the state to the app when it owns the value', async () => {
    const change = vi.fn()
    render(<><Switch aria-label="Alerts" checked={false} onCheckedChange={change} /><ToggleButton pressed onPressedChange={change}>Focus</ToggleButton></>)
    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false')
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('a toggle button keeps the native props of a button', () => {
    render(<><form id="settings" /><ToggleButton type="submit" form="settings" name="action" value="save">Save</ToggleButton></>)
    const { type, name, value } = screen.getByRole<HTMLButtonElement>('button')
    expect([type, name, value, screen.getByRole('button').getAttribute('form')]).toEqual(['submit', 'action', 'save', 'settings'])
  })

  it('a switch and a slider go back with their form, whoever owns the value', async () => {
    const Owned = () => {
      const [on, setOn] = useState(false)
      return <Switch label="Owned" checked={on} onCheckedChange={setOn} />
    }
    render(<form><Switch label="Alerts" name="alerts" defaultChecked /><Owned /><Slider label="Volume" name="volume" defaultValue={40} /><button type="reset">Reset</button></form>)
    const shown = () => [...screen.getAllByRole('switch').map(control => control.getAttribute('aria-checked')), screen.getByRole('slider').getAttribute('aria-valuenow')]
    for (const control of screen.getAllByRole('switch')) await userEvent.click(control)
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })
    expect(shown()).toEqual(['false', 'true', '41'])
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(shown()).toEqual(['true', 'false', '40'])
    expect([...new FormData(document.querySelector('form')!)]).toEqual([['alerts', 'on'], ['volume', '40']])
  })

  it('a switch goes back with a form inside a shadow root', () => {
    const shadow = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
    render(<form><Switch label="Alerts" defaultChecked /></form>, { container: shadow.appendChild(document.createElement('div')) })
    const control = shadow.querySelector('button')!
    fireEvent.click(control)
    expect(control.getAttribute('aria-checked')).toBe('false')
    // The browser's own reset event stays inside the shadow root.
    fireEvent(shadow.querySelector('form')!, new Event('reset', { bubbles: true, composed: false }))
    expect(control.getAttribute('aria-checked')).toBe('true')
  })

  it('a switch submits its value with a form, and nothing while it is off or disabled', async () => {
    render(<form><Switch label="A" name="a" defaultChecked /><Switch label="B" name="b" value="yes" defaultChecked /><Switch label="C" name="c" /><Switch label="D" name="d" defaultChecked disabled /></form>)
    const data = () => [...new FormData(document.querySelector('form')!)]
    expect(data()).toEqual([['a', 'on'], ['b', 'yes']])
    await userEvent.click(screen.getByRole('switch', { name: 'A' }))
    expect(data()).toEqual([['b', 'yes']])
  })
})

describe('Slider', () => {
  it('moves by its step from the keyboard and reports one number', () => {
    const change = vi.fn()
    render(<Slider label="Volume" defaultValue={40} max={50} step={5} onValueChange={change} />)
    const slider = screen.getByRole('slider', { name: 'Volume' })
    expect(slider.getAttribute('aria-valuenow')).toBe('40')
    slider.focus()
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    fireEvent.keyDown(slider, { key: 'End' })
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(change.mock.calls).toEqual([[45], [50]])
  })

  it('stops at the last whole step, as the form sends it', () => {
    render(<><Slider label="Thirds" max={10} step={3} /><Slider label="Tenths" max={0.7} step={0.1} /><Slider label="Short" max={0.33} step={0.1} /></>)
    const end = (name: string) => {
      fireEvent.keyDown(screen.getByRole('slider', { name }), { key: 'End' })
      return screen.getByRole('slider', { name }).getAttribute('aria-valuenow')
    }
    expect([end('Thirds'), end('Tenths'), end('Short')]).toEqual(['9', '0.7', '0.3'])
  })

  it('stays where it is when the app prevents a key', () => {
    const change = vi.fn()
    const slots: unknown[] = []
    render(<Slider label="Volume" defaultValue={40} onKeyDown={(event) => { slots.push(event.currentTarget.dataset.slot); event.preventDefault() }} onPointerDown={event => slots.push(event.currentTarget.dataset.slot)} onValueChange={change} />)
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' })
    expect(change).not.toHaveBeenCalled()
    fireEvent.pointerDown(screen.getByRole('slider'))
    expect(slots).toEqual(['slider', 'slider'])
  })

  it('moves ten steps with Page Down, and turns the arrow keys around when inverted', () => {
    const change = vi.fn()
    render(<Slider label="Volume" defaultValue={500} max={1000} step={5} inverted onValueChange={change} />)
    const slider = screen.getByRole('slider', { name: 'Volume' })
    fireEvent.keyDown(slider, { key: 'PageDown' })
    fireEvent.keyDown(slider, { key: 'ArrowLeft' })
    expect(change.mock.calls).toEqual([[450], [455]])
  })
})

describe('Progress', () => {
  it('names its amount, and has none while the amount is unknown', () => {
    render(<><Progress label="Upload" value={30} max={60} /><Progress label="Wait" value={null} /></>)
    const upload = screen.getByRole('progressbar', { name: 'Upload' })
    expect(['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext', 'data-state'].map(name => upload.getAttribute(name))).toEqual(['0', '60', '30', '50%', 'loading'])
    const wait = screen.getByRole('progressbar', { name: 'Wait' })
    expect(wait.hasAttribute('aria-valuenow')).toBe(false)
    expect(wait.getAttribute('data-state')).toBe('indeterminate')
  })
})

it('Surface draws a section, or its child, with the padding it is given', () => {
  const { container } = render(<><Surface>One</Surface><Surface asChild padding="compact"><article>Two</article></Surface></>)
  expect([...container.children].map(({ tagName, className, textContent }) => [tagName, className, textContent])).toEqual([['SECTION', 'fg-surface', 'One'], ['ARTICLE', 'fg-surface', 'Two']])
  expect([...container.children].map(child => child.getAttribute('data-padding'))).toEqual(['default', 'compact'])
})
