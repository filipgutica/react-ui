'use client'

import { Fragment, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Menu } from '@base-ui/react/menu'

import { cx } from '../lib/cx.js'
import { MoreIcon } from '../lib/icons.js'
import { moveFocus } from '../lib/move-focus.js'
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
  const home = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const selected = useRef<string>(null)
  const left = useRef(false)

  const actions = items.filter(item => item.tone !== 'danger')
  const rows = [...actions, ...items.filter(item => item.tone === 'danger')]

  return (
    <div data-slot="overflow-menu" className={cx('fg-overflow-menu', className)} {...props}>
      <Menu.Root
        modal={false}
        open={open}
        onOpenChange={(next, { reason }) => {
          left.current = reason === 'outside-press' || reason === 'focus-out'
          setOpen(next)
        }}
        onOpenChangeComplete={(next) => {
          const id = selected.current
          selected.current = null
          if (next || id === null) return
          trigger.current?.focus()
          onSelect(id)
        }}
      >
        <Menu.Trigger ref={trigger} className="fg-overflow-menu__trigger fg-quiet-action" aria-label={label} disabled={disabled}>
          <MoreIcon />
        </Menu.Trigger>
        {/* In place and not at the end of the page, so a menu in a modal dialog is on top of it and not inert. */}
        <Menu.Portal container={home}>
          <Menu.Positioner className="fg-overflow-menu__positioner" align="end" sideOffset={4} positionMethod="fixed">
            <Menu.Popup
              className="fg-overflow-menu__content"
              // Back to the button, wherever the menu was opened from, unless the reader has gone on to something else.
              finalFocus={() => !left.current && trigger.current}
              onKeyDown={event => moveFocus(event, { items: '[role="menuitem"]', vertical: true })}
            >
              {rows.map((item, index) => (
                <Fragment key={item.id}>
                  {index > 0 && index === actions.length ? <Menu.Separator className="fg-overflow-menu__separator" /> : null}
                  <Menu.Item nativeButton render={<button />} className="fg-overflow-menu__item" data-tone={item.tone} disabled={item.disabled} label={item.label} onClick={() => { selected.current = item.id }}>
                    {item.icon}
                    {item.label}
                  </Menu.Item>
                </Fragment>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <div ref={home} />
    </div>
  )
}
