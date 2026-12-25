'use client'

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent, SyntheticEvent, TouchEvent } from 'react'
import { flushSync } from 'react-dom'

import { cx } from '../lib/cx.js'
import { OverflowMenu } from './overflow-menu.js'
import type { OverflowMenuItem } from './overflow-menu.js'
import { TaskRow } from './tasks.js'
import type { TaskRowProps } from './tasks.js'

export interface ActionTaskRowProps extends Omit<TaskRowProps, 'actions'> {
  /** Every action on the task. The row's menu always lists them all. */
  items: readonly OverflowMenuItem[]
  /** Runs for a menu item, a revealed button, or a full right swipe. */
  onAction: (id: string) => void
  /** The menu button's name. The default is "More actions for" and the title. */
  menuLabel?: string | undefined
  /** Item ids that a left swipe reveals as buttons, two at most. The swipe itself runs nothing. */
  swipeActions?: readonly string[] | undefined
  /** The item id that a full right swipe runs on release. Offer Undo for it. A danger item never runs this way. */
  swipeRightAction?: string | undefined
}

/** Leaves the phone's own back and forward gestures alone. */
const EDGE = 24
/** How far a finger moves before the row decides what the movement means. */
const SLOP = 10
const LONG_PRESS = 500
/** Parts of the row that keep the browser's own menu and touches. */
const NATIVE = '.fg-task-row__note, input:not([type="checkbox"]), textarea, [contenteditable]'

interface Gesture {
  pointer: number
  x: number
  y: number
  canSwipe: boolean
  /** Where the row was when the finger landed: 0, or minus the width of the revealed buttons. */
  from: number
  side: 'left' | 'right' | null
}

const hasSelection = (element: Element) => {
  const selection = window.getSelection()
  return selection !== null && !selection.isCollapsed && selection.containsNode(element, true)
}
const inside = (event: SyntheticEvent, selector: string) => event.target instanceof Element && event.target.closest(selector) !== null

/** A `TaskRow` whose actions are in a menu, on a long press or right click, and, when you opt in, on a swipe. */
export function ActionTaskRow({
  className, title, items, onAction, menuLabel = `More actions for ${title}`, swipeActions = [], swipeRightAction, disabled = false,
  ref, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onTouchEnd, onContextMenu, onKeyDown, ...props
}: ActionTaskRowProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [side, setSide] = useState<Gesture['side']>(null)
  const [revealed, setRevealed] = useState(false)
  const [armed, setArmed] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const gesture = useRef<Gesture>(null)
  const offset = useRef(0)
  const press = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** Listens to the whole page while a finger is on the row. */
  const watch = useRef<AbortController>(null)
  const swallowTap = useRef(false)
  const hadSelection = useRef(false)
  useImperativeHandle(ref, () => row.current as HTMLLIElement, [])

  const usable = (id: string | undefined) => items.find(item => item.id === id && !item.disabled)
  const leftItems = swipeActions.slice(0, 2).flatMap(id => usable(id) ?? [])
  const rightItem = [usable(swipeRightAction)].find(item => item?.tone !== 'danger')
  const swipeable = !disabled && (leftItems.length > 0 || rightItem !== undefined)

  const moveTo = (x: number) => {
    offset.current = x
    row.current?.style.setProperty('--fg-swipe-x', `${x}px`)
  }
  /** Lets go of the row, so it glides to `x`. */
  const settle = useCallback((x: number) => {
    gesture.current = null
    offset.current = x
    setArmed(false)
    setRevealed(x !== 0)
    const element = row.current
    if (!element) return
    element.removeAttribute('data-dragging')
    element.style.setProperty('--fg-swipe-x', `${x}px`)
    if (x !== 0) return
    const glide = element.querySelector('.fg-task-row__actions')?.getAnimations() ?? []
    void Promise.allSettled(glide.map(animation => animation.finished)).then(() => {
      if (offset.current === 0 && gesture.current?.side == null) setSide(null)
    })
  }, [])

  /** Forgets the finger: no long press, no swipe, no page listeners. */
  const release = useCallback(() => {
    clearTimeout(press.current)
    watch.current?.abort()
    gesture.current = null
  }, [])

  const openMenu = () => {
    release()
    // The menu is placed from the row, so the row is back at rest before the menu opens.
    if (side) settle(0)
    setSide(null)
    setMenuOpen(true)
  }

  useEffect(() => release, [release])
  useEffect(() => {
    if (!disabled) return
    release()
    if (offset.current !== 0) settle(0)
  }, [disabled, release, settle])
  useEffect(() => {
    const element = row.current
    if (!swipeable || !element) return
    // Without this, Chrome drops a tap that soon follows a swipe. React's own touchmove listener cannot cancel.
    const hold = (event: globalThis.TouchEvent) => { if (gesture.current?.side && event.cancelable) event.preventDefault() }
    element.addEventListener('touchmove', hold, { passive: false })
    return () => element.removeEventListener('touchmove', hold)
  }, [swipeable])
  useEffect(() => {
    if (!revealed) return
    const close = () => settle(0)
    const outside = (event: Event) => { if (!(event.target instanceof Node && row.current?.contains(event.target))) close() }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('scroll', close, true)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('scroll', close, true)
      document.removeEventListener('keydown', escape)
    }
  }, [revealed, settle])

  const cancel = () => {
    const current = gesture.current
    release()
    if (!current?.side) return
    swallowTap.current = true
    settle(current.from)
  }

  const start = (event: PointerEvent<HTMLLIElement>) => {
    onPointerDown?.(event)
    // A second finger. The page listeners below have cancelled any swipe.
    if (!event.isPrimary) return
    cancel()
    swallowTap.current = false
    hadSelection.current = hasSelection(event.currentTarget)
    if (disabled || event.pointerType !== 'touch' || inside(event, `.fg-overflow-menu__content, ${NATIVE}`)) return
    gesture.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      canSwipe: event.clientX > EDGE && event.clientX < window.innerWidth - EDGE,
      from: offset.current,
      side: null,
    }
    // A second finger can land anywhere on the page, and the row's own events never show it.
    const { signal } = watch.current = new AbortController()
    const other = ({ pointerId }: globalThis.PointerEvent) => { if (pointerId !== event.pointerId) cancel() }
    const lifted = ({ pointerId }: globalThis.PointerEvent) => { if (pointerId === event.pointerId) cancel() }
    document.addEventListener('pointerdown', other, { capture: true, signal })
    // The row handles these first. This catches a finger whose target left the page.
    document.addEventListener('pointerup', lifted, { signal })
    document.addEventListener('pointercancel', lifted, { signal })
    if (hadSelection.current || inside(event, '.fg-task-row__swipe')) return
    // Safari on a phone sends no contextmenu event, so the row times a long press itself.
    press.current = setTimeout(() => {
      swallowTap.current = true
      openMenu()
    }, LONG_PRESS)
  }

  /** A right swipe counts past 35% of the row, or 120px, and only while it is still mostly sideways. */
  const isFull = (x: number, y: number, width: number) => x >= Math.min(width * 0.35, 120) && Math.abs(y) * 2 < x

  const move = (event: PointerEvent<HTMLLIElement>) => {
    onPointerMove?.(event)
    const current = gesture.current
    if (!current || current.pointer !== event.pointerId) return
    const x = event.clientX - current.x
    const y = event.clientY - current.y
    if (!current.side) {
      if (Math.hypot(x, y) < SLOP) return
      clearTimeout(press.current)
      const next = x < 0 || current.from < 0 ? 'left' : 'right'
      if (!current.canSwipe || Math.abs(x) < Math.abs(y) * 2 || (next === 'left' ? !leftItems.length : !rightItem)) {
        release()
        return
      }
      current.side = next
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.setAttribute('data-dragging', '')
      event.currentTarget.style.setProperty('--fg-swipe-width', `${event.currentTarget.offsetWidth}px`)
      // The buttons must be on the page before the next line measures them.
      flushSync(() => setSide(next))
    }
    if (current.side === 'left') {
      const width = event.currentTarget.querySelector<HTMLElement>('.fg-task-row__swipe')?.offsetWidth ?? 0
      moveTo(Math.min(0, Math.max(-width, current.from + x)))
      return
    }
    const width = event.currentTarget.offsetWidth
    moveTo(Math.min(width, Math.max(0, x)))
    setArmed(isFull(x, y, width))
  }

  const end = (event: PointerEvent<HTMLLIElement>) => {
    onPointerUp?.(event)
    const current = gesture.current
    if (!current || current.pointer !== event.pointerId) return
    release()
    if (!current.side) {
      // A tap on an open row only closes it, unless it is on one of the row's action buttons.
      if (current.from < 0 && !inside(event, '.fg-task-row__swipe, .fg-overflow-menu')) {
        swallowTap.current = true
        settle(0)
      }
      return
    }
    swallowTap.current = true
    if (current.side === 'left') {
      const width = event.currentTarget.querySelector<HTMLElement>('.fg-task-row__swipe')?.offsetWidth ?? 0
      settle(!disabled && offset.current < -width / 2 ? -width : 0)
      return
    }
    settle(0)
    if (!disabled && rightItem && isFull(event.clientX - current.x, event.clientY - current.y, event.currentTarget.offsetWidth)) onAction(rightItem.id)
  }

  const swallow = (event: TouchEvent<HTMLLIElement>) => {
    onTouchEnd?.(event)
    // Stops the click, and the focus change that would close the menu, after a swipe or a long press.
    if (swallowTap.current && event.cancelable) event.preventDefault()
    if (event.touches.length === 0) swallowTap.current = false
  }

  const context = (event: MouseEvent<HTMLLIElement>) => {
    onContextMenu?.(event)
    if (event.defaultPrevented || disabled || inside(event, NATIVE)) return
    // A right click on a Mac selects the word under it first, so only an earlier selection counts.
    const selected = event.button === 2 || event.ctrlKey ? hadSelection.current : hasSelection(event.currentTarget)
    if (selected) return
    event.preventDefault()
    if (inside(event, '.fg-overflow-menu__content')) return
    // On Android this is the long press, with the finger still down.
    if (gesture.current) swallowTap.current = true
    openMenu()
  }

  const key = (event: ReactKeyboardEvent<HTMLLIElement>) => {
    onKeyDown?.(event)
    // Safari sends no contextmenu event for these keys. Where one does follow, it finds the menu open.
    if (!(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) return
    if (event.defaultPrevented || disabled || inside(event, `.fg-overflow-menu__content, ${NATIVE}`) || hasSelection(event.currentTarget)) return
    event.preventDefault()
    openMenu()
  }

  return (
    <TaskRow
      {...props}
      ref={row}
      title={title}
      disabled={disabled}
      className={cx('fg-action-task-row', className)}
      data-swipeable={swipeable ? '' : undefined}
      data-swipe={side ?? undefined}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        cancel()
      }}
      onTouchEnd={swallow}
      onContextMenu={context}
      onKeyDown={key}
      actions={(
        <>
          <OverflowMenu
            label={menuLabel}
            items={items}
            onSelect={onAction}
            disabled={disabled}
            open={menuOpen}
            onOpenChange={open => open ? openMenu() : setMenuOpen(false)}
          />
          {side === 'left'
            ? (
                <div className="fg-task-row__swipe">
                  {leftItems.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className="fg-task-row__swipe-action"
                      data-tone={item.tone}
                      disabled={disabled}
                      onClick={(event) => {
                        // This button leaves, so focus goes to one that stays and a dialog can return it there.
                        event.currentTarget.closest('.fg-task-row')?.querySelector<HTMLElement>('.fg-overflow-menu__trigger')?.focus()
                        settle(0)
                        onAction(item.id)
                      }}
                    >
                      {item.icon}
                      <span>{item.label}<span className="fg-sr-only"> {title}</span></span>
                    </button>
                  ))}
                </div>
              )
            : null}
          {side === 'right' && rightItem
            ? <div className="fg-task-row__swipe-cue" data-armed={armed ? '' : undefined} aria-hidden="true">{rightItem.icon}{rightItem.label}</div>
            : null}
        </>
      )}
    />
  )
}
