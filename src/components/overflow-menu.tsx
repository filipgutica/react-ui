'use client'

import { Fragment, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { DropdownMenu } from 'radix-ui'

import { cx } from '../lib/cx.js'
import { MoreIcon } from '../lib/icons.js'
import { useControllable } from '../lib/use-controllable.js'

export interface OverflowMenuItem {
  id: string
  label: string
  icon?: ReactNode | undefined
  /** A destructive action. It goes last, after a separator. */
  tone?: 'danger' | undefined
  disabled?: boolean | undefined
}

export interface OverflowMenuProps extends Omit<ComponentProps<'div'>, 'onSelect' | 'children'> {
  /** The trigger's accessible name. Name what it acts on, such as "More actions for Buy milk". */
  label: string
  items: readonly OverflowMenuItem[]
  /** Runs once the menu has closed and focus is back on the trigger, so a dialog it opens returns focus there. */
  onSelect: (id: string) => void
  disabled?: boolean | undefined
  /** Set it, with `onOpenChange`, to open the menu from somewhere else too, such as a right click on the row. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
}

export function OverflowMenu({ className, label, items, onSelect, disabled = false, open: openProp, onOpenChange, ...props }: OverflowMenuProps) {
  const [open, setOpen] = useControllable({ value: openProp, defaultValue: false, onChange: onOpenChange })
  const trigger = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const selected = useRef<string>(null)
  const leaving = useRef(false)
  const touched = useRef(false)

  const actions = items.filter(item => item.tone !== 'danger')
  const rows = [...actions, ...items.filter(item => item.tone === 'danger')]

  return (
    <div data-slot="overflow-menu" className={cx('fg-overflow-menu', className)} {...props}>
      {/* Not modal and not portalled, so Tab closes the menu and moves on from its place in the page. */}
      <DropdownMenu.Root modal={false} open={open} onOpenChange={setOpen}>
        <DropdownMenu.Trigger
          ref={trigger}
          className="fg-overflow-menu__trigger fg-quiet-action"
          aria-label={label}
          disabled={disabled}
          onPointerDown={(event) => {
            // Radix opens as soon as a finger lands, so a scroll or an edge swipe that starts here would open the menu. Wait for the tap.
            // Radix still closes an open menu itself.
            touched.current = event.pointerType === 'touch' && !open
            if (touched.current) event.preventDefault()
          }}
          onClick={() => {
            if (touched.current) setOpen(!open)
            touched.current = false
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp') return
            event.preventDefault()
            setOpen(true)
            // The menu button pattern opens on the last item from Up Arrow. Radix focuses the first.
            requestAnimationFrame(() => {
              const enabled = content.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([data-disabled])')
              enabled?.[enabled.length - 1]?.focus()
            })
          }}
        >
          <MoreIcon />
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          ref={content}
          className="fg-overflow-menu__content"
          align="end"
          sideOffset={4}
          loop
          onPointerUpCapture={(event) => {
            // Radix takes any pointer release on an item as a choice. The one that ends a right click is not.
            if (event.button !== 0 || event.ctrlKey) event.stopPropagation()
          }}
          onKeyDownCapture={(event) => {
            if (event.key !== 'Tab') return
            // Radix cancels Tab. Keep it from seeing the key, and close once focus has moved.
            event.stopPropagation()
            leaving.current = true
            setTimeout(() => setOpen(false))
          }}
          onCloseAutoFocus={(event) => {
            if (leaving.current) event.preventDefault()
            leaving.current = false
            const id = selected.current
            selected.current = null
            if (id === null) return
            event.preventDefault()
            trigger.current?.focus()
            onSelect(id)
          }}
        >
          {rows.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 && index === actions.length ? <DropdownMenu.Separator className="fg-overflow-menu__separator" /> : null}
              <DropdownMenu.Item className="fg-overflow-menu__item" data-tone={item.tone} disabled={item.disabled} textValue={item.label} onSelect={() => { selected.current = item.id }}>
                {item.icon}
                {item.label}
              </DropdownMenu.Item>
            </Fragment>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </div>
  )
}
