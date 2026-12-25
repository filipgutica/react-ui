// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Button, Checkbox, ChipGroup, Dialog, DialogContent, DialogTitle, Field, Input, QuickEntry, TaskList, TaskRow, UndoBar } from '../src/index.js'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('QuickEntry', () => {
  it('clears before it reports, so a handler can put text back', async () => {
    const calls: string[] = []
    const Entry = () => {
      const [value, setValue] = useState('')
      return <QuickEntry label="New task" value={value} onValueChange={(next) => { calls.push(`value:${next}`); setValue(next) }} onAdd={(text) => { calls.push(`add:${text}`) }} />
    }
    render(<Entry />)
    const field = screen.getByRole('textbox', { name: 'New task' })
    await userEvent.type(field, ' a {Enter}')
    expect(calls.slice(-2)).toEqual(['value:', 'add:a'])
    expect(field).toHaveProperty('value', '')
    expect(document.activeElement).toBe(field)
  })

  it('ignores empty text', async () => {
    const onAdd = vi.fn()
    render(<QuickEntry label="New task" onAdd={onAdd} />)
    await userEvent.type(screen.getByRole('textbox'), '  {Enter}')
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('still adds while busy', async () => {
    const onAdd = vi.fn()
    render(<QuickEntry label="New task" busy onAdd={onAdd} />)
    await userEvent.type(screen.getByRole('textbox'), 'a')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledExactlyOnceWith('a')
  })

  it.each([{ isComposing: true }, { keyCode: 229 }])('leaves the Enter that commits a composition alone: %o', (init) => {
    render(<QuickEntry label="New task" onAdd={() => {}} />)
    // fireEvent returns false when the default action, the submit, is prevented.
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ...init })).toBe(false)
  })
})

describe('TaskRow', () => {
  it('names the check by the task, and the edit button by the task and its meta', async () => {
    const onEdit = vi.fn()
    const onCheckedChange = vi.fn()
    render(<TaskList label="Today"><TaskRow title="Buy milk" meta="6:00 PM" checked={false} onCheckedChange={onCheckedChange} onEdit={onEdit} note={<Button>Retry</Button>} /></TaskList>)
    await userEvent.click(screen.getByRole('button', { name: 'Edit Buy milk 6:00 PM' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onCheckedChange).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Buy milk' }))
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(onEdit).toHaveBeenCalledOnce()
  })
})

describe('ChipGroup', () => {
  it('reports a new choice, and does nothing for the current one', async () => {
    const onValueChange = vi.fn()
    render(<ChipGroup label="Due" defaultValue="none" onValueChange={onValueChange} items={[{ value: 'none', label: 'No date' }, { value: 'today', label: 'Today', detail: '6:00 PM' }]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Today 6:00 PM', pressed: false }))
    await userEvent.click(screen.getByRole('button', { name: 'Today 6:00 PM', pressed: true }))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('today')
  })
})

describe('UndoBar', () => {
  const bar = (message: string, onOpenChange: (open: boolean) => void) => <UndoBar open message={message} duration={1000} onOpenChange={onOpenChange} onUndo={() => {}} />

  it('closes after its duration, and a new message starts the time again', () => {
    vi.useFakeTimers()
    const onOpenChange = vi.fn()
    const { rerender } = render(bar('One', onOpenChange))
    act(() => { vi.advanceTimersByTime(900) })
    rerender(bar('Two', onOpenChange))
    act(() => { vi.advanceTimersByTime(900) })
    expect(onOpenChange).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(100) })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('holds the time left while focus is on it', () => {
    vi.useFakeTimers()
    const onOpenChange = vi.fn()
    render(bar('One', onOpenChange))
    act(() => { vi.advanceTimersByTime(600) })
    act(() => { screen.getByRole('button', { name: 'Undo' }).focus() })
    act(() => { vi.advanceTimersByTime(5000) })
    expect(onOpenChange).not.toHaveBeenCalled()
    act(() => { screen.getByRole('button', { name: 'Undo' }).blur() })
    act(() => { vi.advanceTimersByTime(399) })
    expect(onOpenChange).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onOpenChange).toHaveBeenCalledOnce()
  })
})

describe('Button', () => {
  it('ignores a press while loading, and does not submit its form', async () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn()
    render(<form onSubmit={onSubmit}><Button type="submit" loading onClick={onClick}>Save</Button></form>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('Field', () => {
  it('names the control and links its error', () => {
    render(<Field label="Email" description="Work address" error="Enter an address"><Input aria-describedby="other" /></Field>)
    const field = screen.getByRole('textbox', { name: 'Email' })
    const error = screen.getByText('Enter an address')
    expect(field.getAttribute('aria-describedby')).toBe(`other ${error.id}`)
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText('Work address')).toBeNull()
  })

  it('names a checkbox', () => {
    render(<Field label="Done"><Checkbox /></Field>)
    expect(screen.getByRole('checkbox', { name: 'Done' })).toBeTruthy()
  })
})

describe('refs', () => {
  it('reach the dialog and still let it open', () => {
    const ref = createRef<HTMLDialogElement>()
    render(<Dialog defaultOpen><DialogContent ref={ref}><DialogTitle>Title</DialogTitle></DialogContent></Dialog>)
    expect(ref.current?.open).toBe(true)
  })
})

describe('server rendering', () => {
  it('renders an open dialog closed until the browser shows it', () => {
    const html = renderToString(<Dialog defaultOpen><DialogContent><DialogTitle>Title</DialogTitle></DialogContent></Dialog>)
    expect(html).toContain('Title')
    expect(html).not.toMatch(/<dialog[^>]* open/)
  })
})
