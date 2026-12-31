'use client'

import { cloneElement, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import type { ComponentProps, ElementType, HTMLAttributes, MouseEventHandler, ReactElement, ReactNode, Ref } from 'react'

import { cx } from '../lib/cx.js'
import { CheckIcon } from '../lib/icons.js'
import { PeriodReaderContext, usePeriodReader } from '../lib/read-period.js'
import { Slot } from '../lib/slot.js'
import { useControllable } from '../lib/use-controllable.js'
import { Button } from './button.js'
import { Checkbox } from './choice.js'

export interface TaskListProps extends ComponentProps<'ul'> {
  /** Names the list, such as "Today". */
  label: string
}

export function TaskList({ className, label, ...props }: TaskListProps) {
  // Safari drops the list role from a list without markers unless it is set.
  return <ul data-slot="task-list" role="list" aria-label={label} className={cx('fg-task-list', className)} {...props} />
}

export interface TaskRowProps extends Omit<ComponentProps<'li'>, 'title' | 'children'> {
  /** The task. It names the check. */
  title: string
  checked?: boolean | undefined
  defaultChecked?: boolean | undefined
  onCheckedChange?: ((checked: boolean) => void) | undefined
  /** Opens the task's editor. Without it the title is plain text. */
  onEdit?: (() => void) | undefined
  /** The verb that starts the edit button's name. */
  editLabel?: string | undefined
  /** Text or badges under the title. It is part of the edit button, so it holds no controls. */
  meta?: ReactNode | undefined
  /** One control at the end of the row, such as an `OverflowMenu`. */
  actions?: ReactNode | undefined
  /** A line under the row that may hold a control, such as "Not saved" with Retry. */
  note?: ReactNode | undefined
  disabled?: boolean | undefined
}

/** One task: a check, an edit button, and an optional action, as separate targets. Put it in a `TaskList`. */
export function TaskRow({
  className, title, checked, defaultChecked, onCheckedChange, onEdit, editLabel = 'Edit', meta, actions, note, disabled = false, ...props
}: TaskRowProps) {
  const text = (
    <>
      <span className="fg-task-row__title">{title}</span>
      {meta ? <>{' '}<span className="fg-task-row__meta">{meta}</span></> : null}
    </>
  )
  return (
    <li data-slot="task-row" className={cx('fg-task-row', className)} data-disabled={disabled ? '' : undefined} {...props}>
      <Checkbox
        round
        className="fg-task-row__check"
        aria-label={title}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
      {onEdit
        ? (
            <button
              type="button"
              className="fg-task-row__body"
              disabled={disabled}
              onClick={(event) => {
                // Safari does not focus a pressed button. Focus it, so the editor returns focus here.
                event.currentTarget.focus()
                onEdit()
              }}
            >
              <span className="fg-sr-only">{editLabel}</span>{' '}
              {text}
            </button>
          )
        : <div className="fg-task-row__body">{text}</div>}
      {actions ? <div className="fg-task-row__actions">{actions}</div> : null}
      {note ? <div className="fg-task-row__note">{note}</div> : null}
    </li>
  )
}

export interface QuickEntryProps extends Omit<ComponentProps<'form'>, 'onSubmit' | 'defaultValue' | 'noValidate'> {
  /** Names the field, such as "New task". It is visually hidden. */
  label: string
  /** Receives the trimmed text after the field has cleared. */
  onAdd: (text: string) => void
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  placeholder?: string | undefined
  addLabel?: string | undefined
  /** Shows a spinner on Add. The reader can still type and add. */
  busy?: boolean | undefined
  inputRef?: Ref<HTMLInputElement> | undefined
  /** Other native props for the field, such as `maxLength`. */
  inputProps?: Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'ref'> | undefined
  /** Options under the field, such as a `ChipGroup`. Pressing a button here leaves focus in the field. */
  children?: ReactNode | undefined
}

/** Adds one item after another. The field never disables and keeps focus, so a phone keyboard stays open. */
export function QuickEntry({
  className, label, onAdd, value, defaultValue = '', onValueChange, placeholder, addLabel = 'Add', busy = false, inputRef, inputProps, children, onMouseDown, ...props
}: QuickEntryProps) {
  const [draft, setDraft] = useControllable({ value, defaultValue, onChange: onValueChange })
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const fieldId = inputProps?.id ?? id
  useImperativeHandle(inputRef, () => input.current as HTMLInputElement)

  const keepFocus: MouseEventHandler<HTMLFormElement> = (event) => {
    onMouseDown?.(event)
    if (document.activeElement === input.current && event.target instanceof Element && event.target.closest('button')) event.preventDefault()
  }

  return (
    <form
      data-slot="quick-entry"
      className={cx('fg-quick-entry', className)}
      {...props}
      onMouseDown={keepFocus}
      onSubmit={(event) => {
        event.preventDefault()
        input.current?.focus()
        const text = draft.trim()
        if (!text) return
        setDraft('')
        onAdd(text)
      }}
    >
      <div className="fg-quick-entry__bar">
        <label className="fg-sr-only" htmlFor={fieldId}>{label}</label>
        <input
          type="text"
          autoComplete="off"
          enterKeyHint="enter"
          placeholder={placeholder}
          {...inputProps}
          ref={input}
          id={fieldId}
          className={cx('fg-input', inputProps?.className)}
          data-size="md"
          value={draft}
          onChange={(event) => {
            inputProps?.onChange?.(event)
            setDraft(event.currentTarget.value)
          }}
          onKeyDown={(event) => {
            inputProps?.onKeyDown?.(event)
            // This Enter commits an input-method composition. Safari reports it only as key code 229.
            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault()
          }}
        />
        <Button type="submit" aria-busy={busy || undefined}>{addLabel}</Button>
      </div>
      {children}
    </form>
  )
}

export interface ChipItem<T extends string = string> {
  value: T
  label: string
  /** A second visible line, such as the exact time of a due preset. */
  detail?: string | undefined
  /** The machine-readable form of `detail`. It puts the detail in a `<time>`. */
  dateTime?: string | undefined
  disabled?: boolean | undefined
}

export interface ChipGroupProps<T extends string = string> extends Omit<ComponentProps<'div'>, 'defaultValue' | 'children'> {
  /** Names the group, such as "Due". */
  label: string
  items: readonly ChipItem<T>[]
  /** The selected item, or null for none. */
  value?: T | null | undefined
  defaultValue?: T | null | undefined
  onValueChange?: ((value: T) => void) | undefined
  disabled?: boolean | undefined
}

/** Shortcuts with at most one selected. Give the group an item that resets it, such as "No date". */
export function ChipGroup<T extends string = string>({
  className, label, items, value, defaultValue = null, onValueChange, disabled = false, ...props
}: ChipGroupProps<T>) {
  const [selected, setSelected] = useControllable<T | null>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== null) onValueChange?.(next) },
  })
  return (
    <div data-slot="chip-group" role="group" aria-label={label} className={cx('fg-chip-group', className)} {...props}>
      {items.map(item => (
        <button
          key={item.value}
          type="button"
          className="fg-chip"
          aria-pressed={item.value === selected}
          disabled={disabled || item.disabled}
          onClick={() => { if (item.value !== selected) setSelected(item.value) }}
        >
          <span className="fg-chip__label">{item.value === selected ? <CheckIcon /> : null}{item.label}</span>
          {item.detail ? <>{' '}{item.dateTime ? <time className="fg-chip__detail" dateTime={item.dateTime}>{item.detail}</time> : <span className="fg-chip__detail">{item.detail}</span>}</> : null}
        </button>
      ))}
    </div>
  )
}

/** A grid of tiles. Their trends that have the same `labels` read the same period together. */
export function StatTiles({ className, ...props }: ComponentProps<'div'>) {
  return <PeriodReaderContext value={usePeriodReader()}><div data-slot="stat-tiles" className={cx('fg-stat-tiles', className)} {...props} /></PeriodReaderContext>
}

export interface StatTileProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'children'> {
  label: string
  value: ReactNode
  unit?: string | undefined
  /** A `Change`, before the context. */
  change?: ReactNode | undefined
  /** A line that says what the number means. */
  context?: ReactNode | undefined
  /** A `Sparkline`, at the foot of the tile. */
  trend?: ReactNode | undefined
  icon?: ReactNode | undefined
  /** Draws a link to the records the tile counts. */
  href?: string | undefined
  /** Draws a button, such as a filter for the list below. With `asChild` it goes to the child. */
  onClick?: MouseEventHandler<HTMLElement> | undefined
  /** Marks the page a link opens, or the filter a button has on. */
  current?: boolean | undefined
  /** Draws the single childless child, such as a router link, as the tile. */
  asChild?: boolean | undefined
  children?: ReactElement | undefined
  ref?: Ref<HTMLElement> | undefined
}

const isShown = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false && node !== ''
/** The name of a link or a button reads as one string, so its parts need a pause. */
const Pause = () => <span className="fg-sr-only">, </span>

export function StatTile({ className, label, value, unit, change, context, trend, icon, href, onClick, current, asChild = false, children, ...props }: StatTileProps) {
  const isLink = asChild || href !== undefined
  const isButton = !isLink && onClick !== undefined
  const Term: ElementType = isLink || isButton ? 'span' : 'dt'
  const Detail: ElementType = isLink || isButton ? 'span' : 'dd'
  const pause = isLink || isButton ? <Pause /> : null
  const content = (
    <>
      <Term className="fg-stat-tile__label">{label}{icon}</Term>
      {pause}
      <Detail className="fg-stat-tile__value">{value}{unit ? <>{' '}<span className="fg-stat-tile__unit">{unit}</span></> : null}</Detail>
      {isShown(change) || isShown(context) ? <>{pause}<Detail className="fg-stat-tile__context">{change}{isShown(change) && isShown(context) ? ' ' : null}{isShown(context) ? <span>{context}</span> : null}</Detail></> : null}
      {isShown(trend) ? <>{pause}<Detail className="fg-stat-tile__trend">{trend}</Detail></> : null}
    </>
  )
  const Comp: ElementType = asChild ? Slot : href !== undefined ? 'a' : isButton ? 'button' : 'dl'
  return (
    <Comp
      data-slot="stat-tile"
      className={cx('fg-stat-tile', className)}
      data-interactive={isLink || isButton ? '' : undefined}
      href={href}
      type={isButton ? 'button' : undefined}
      onClick={onClick}
      aria-current={isLink && current ? 'page' : undefined}
      aria-pressed={isButton ? current : undefined}
      {...props}
    >
      {asChild && children ? cloneElement(children, undefined, content) : content}
    </Comp>
  )
}

export interface UndoBarProps extends Omit<ComponentProps<'div'>, 'children'> {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** What happened, such as "Completed Buy milk". A new message restarts the time. */
  message: string
  onUndo: () => void
  undoLabel?: string | undefined
  /** How long the bar stays, in milliseconds. It pauses under the pointer, with focus, and on a hidden page. */
  duration?: number | undefined
}

function OpenUndoBar({ onOpenChange, message, onUndo, undoLabel, duration }: Required<Pick<UndoBarProps, 'onOpenChange' | 'message' | 'onUndo' | 'undoLabel' | 'duration'>>) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const paused = hovered || focused || hidden
  const remaining = useRef(duration)
  const close = useRef(onOpenChange)

  useEffect(() => { close.current = onOpenChange })
  useEffect(() => {
    const update = () => setHidden(document.hidden)
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  // A new message starts the full time again. This runs before the timer effect below.
  useEffect(() => { remaining.current = duration }, [duration, message])
  useEffect(() => {
    if (paused) return
    const started = Date.now()
    const timer = setTimeout(() => close.current(false), remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= Date.now() - started
    }
  }, [duration, message, paused])

  return (
    <div
      className="fg-undo-bar__panel"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <span className="fg-undo-bar__message">{message}</span>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          onUndo()
          onOpenChange(false)
        }}
      >
        {undoLabel}
      </Button>
    </div>
  )
}

/** Offers to undo the last action. Keep it mounted, so its live region can announce `message`. */
export function UndoBar({ className, open, onOpenChange, message, onUndo, undoLabel = 'Undo', duration = 10_000, ...props }: UndoBarProps) {
  return (
    <div data-slot="undo-bar" className={cx('fg-undo-bar', className)} {...props}>
      <span role="status" className="fg-sr-only">{open ? message : ''}</span>
      {open ? <OpenUndoBar {...{ onOpenChange, message, onUndo, undoLabel, duration }} /> : null}
    </div>
  )
}
