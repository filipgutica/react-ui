// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ActionTaskRow, TaskList } from '../src/index.js'
import type { ActionTaskRowProps } from '../src/index.js'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const show = (props: Partial<ActionTaskRowProps> = {}) => {
  const onAction = vi.fn()
  render(
    <TaskList label="Today">
      <ActionTaskRow title="Buy milk" items={[{ id: 'edit', label: 'Edit' }, { id: 'archive', label: 'Archive' }]} onAction={onAction} {...props} />
    </TaskList>,
  )
  return onAction
}

describe('ActionTaskRow', () => {
  it('runs a menu item from the visible button with the keyboard', async () => {
    const onAction = show()
    const button = screen.getByRole('button', { name: 'More actions for Buy milk' })
    button.focus()
    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}')
    await vi.waitFor(() => expect(onAction).toHaveBeenCalledExactlyOnceWith('archive'))
    expect(document.activeElement).toBe(button)
  })

  it('swipes only for a usable action, and never right for a danger item', () => {
    const items = [{ id: 'toggle', label: 'Complete' }, { id: 'delete', label: 'Delete', tone: 'danger' as const }, { id: 'off', label: 'Off', disabled: true }]
    const swipes = (props: Partial<ActionTaskRowProps>) => {
      cleanup()
      show({ items, ...props })
      return screen.getByRole('listitem').hasAttribute('data-swipeable')
    }
    expect(swipes({ swipeRightAction: 'toggle' })).toBe(true)
    expect(swipes({ swipeActions: ['delete'] })).toBe(true)
    expect(swipes({})).toBe(false)
    expect(swipes({ swipeRightAction: 'delete' })).toBe(false)
    expect(swipes({ swipeRightAction: 'off', swipeActions: ['off', 'unknown'] })).toBe(false)
    expect(swipes({ swipeRightAction: 'toggle', disabled: true })).toBe(false)
  })

  it.each(['leaves the page', 'is disabled'])('drops a long press when the row %s', (change) => {
    vi.useFakeTimers()
    const row = (disabled: boolean) => <ActionTaskRow title="Buy milk" items={[{ id: 'edit', label: 'Edit' }]} onAction={() => {}} disabled={disabled} />
    const { rerender } = render(row(false))
    fireEvent.pointerDown(screen.getByText('Buy milk'), { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 100 })
    expect(vi.getTimerCount()).toBe(1)
    if (change === 'is disabled') rerender(row(true))
    else cleanup()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves the browser menu alone on a note, an editable field, and a disabled row', () => {
    show({ note: 'Not saved', meta: <input aria-label="Due" /> })
    // fireEvent returns false when the default action is prevented.
    expect(fireEvent.contextMenu(screen.getByText('Not saved'))).toBe(true)
    expect(fireEvent.contextMenu(screen.getByRole('textbox', { name: 'Due' }))).toBe(true)
    expect(fireEvent.contextMenu(screen.getByText('Buy milk'))).toBe(false)
    expect(screen.getByRole('menu')).toBeTruthy()
    cleanup()
    show({ disabled: true })
    expect(fireEvent.contextMenu(screen.getByText('Buy milk'))).toBe(true)
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: 'More actions for Buy milk' })).toHaveProperty('disabled', true)
  })
})
