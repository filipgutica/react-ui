'use client'

import { useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Popover } from '@base-ui/react/popover'

import { cx } from '../lib/cx.js'
import { InfoIcon } from '../lib/icons.js'
import { useHydrated } from '../lib/use-hydrated.js'

export interface InfoTipProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The button's accessible name. Name what it explains, such as "About captures". */
  label: string
  /** The explanation: a sentence or a short paragraph. Never a warning, an error, or a step the reader needs. */
  children: ReactNode
}

/** A definition or a method note behind an information icon. It opens on a press, so it works by touch and keyboard. A page without JavaScript has no button. */
export function InfoTip({ className, label, children, ...props }: InfoTipProps) {
  const home = useRef<HTMLSpanElement>(null)
  const hydrated = useHydrated()
  return (
    <span data-slot="info-tip" className={cx('fg-info-tip', className)} {...props}>
      {hydrated ? (
        <Popover.Root>
          <Popover.Trigger className="fg-info-tip__trigger fg-quiet-action" aria-label={label}>
            <InfoIcon />
          </Popover.Trigger>
          {/* In place and not at the end of the page, so a tip in a modal dialog is on top of it and not inert. */}
          <Popover.Portal container={home}>
            <Popover.Positioner className="fg-info-tip__positioner" align="start" sideOffset={4} collisionPadding={8} positionMethod="fixed">
              <Popover.Popup className="fg-info-tip__content" aria-label={label}>
                {children}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ) : null}
      <span ref={home} />
    </span>
  )
}
