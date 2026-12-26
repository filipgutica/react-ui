'use client'

import { createContext, useContext, useRef } from 'react'
import type { ComponentProps } from 'react'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'

import { cx } from '../lib/cx.js'
import { moveFocus } from '../lib/move-focus.js'
import { renderChild } from '../lib/slot.js'
import { useControllable } from '../lib/use-controllable.js'
import { useGlide } from '../lib/use-glide.js'
import { useMergedRef } from '../lib/use-merged-ref.js'
import { useScrollStrip } from '../lib/use-scroll-strip.js'
import { withVeto } from '../lib/with-veto.js'

const SelectedTab = createContext<string | undefined>(undefined)

export interface TabsProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  /** `manual` waits for Enter or Space. `automatic` shows a view as soon as an arrow key reaches its tab. */
  activationMode?: 'automatic' | 'manual' | undefined
  /** The arrow keys that move between tabs. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /** Draws the single child as this part. */
  asChild?: boolean | undefined
}

const TabsActivation = createContext<TabsProps['activationMode']>('automatic')

export function Tabs({ className, value, defaultValue, onValueChange, activationMode = 'automatic', asChild = false, children, ...props }: TabsProps) {
  const [selected, setSelected] = useControllable<string | undefined>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== undefined) onValueChange?.(next) },
  })
  return (
    <SelectedTab value={selected}>
      <TabsActivation value={activationMode}>
        {/* Null selects no tab. Left to itself, Base UI selects the first one and reports it. */}
        <BaseTabs.Root data-slot="tabs" className={cx('fg-tabs', className)} {...props} {...renderChild(asChild, children)} value={selected ?? null} onValueChange={(next: string) => setSelected(next)} />
      </TabsActivation>
    </SelectedTab>
  )
}

export interface TabsListProps extends ComponentProps<'div'> {
  label: string
  size?: 'sm' | 'md' | undefined
  /** Goes from the last tab to the first with the arrow keys, and back. */
  loop?: boolean | undefined
  /** Draws the single child as this part. */
  asChild?: boolean | undefined
}

const selectedTab = '[role="tab"][aria-selected="true"]'

export function TabsList({ ref, className, label, size = 'md', loop = true, asChild = false, children, onFocus, onKeyDown, ...props }: TabsListProps) {
  const value = useContext(SelectedTab)
  const list = useRef<HTMLDivElement>(null)
  useGlide({ container: list, value, selected: selectedTab })
  useScrollStrip({ strip: list, current: selectedTab, value })
  return (
    <BaseTabs.List
      data-slot="tabs-list"
      aria-label={label}
      data-size={size}
      className={cx('fg-tabs__list fg-scroll-slim', className)}
      {...props}
      {...renderChild(asChild, children)}
      ref={useMergedRef(ref, list)}
      activateOnFocus={useContext(TabsActivation) !== 'manual'}
      loopFocus={loop}
      onFocus={(event) => {
        onFocus?.(event)
        // With no tab selected, Base UI starts at the first one even when it is disabled.
        if (event.target.matches('[aria-disabled="true"]')) event.currentTarget.querySelector<HTMLElement>('[role="tab"]:not([aria-disabled="true"])')?.focus()
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        moveFocus(event, { items: '[role="tab"]', vertical: event.currentTarget.getAttribute('aria-orientation') === 'vertical', loop })
      }}
    />
  )
}

export interface TabsTriggerProps extends Omit<ComponentProps<'button'>, 'value'> {
  value: string
  /** Draws the single child as this part. */
  asChild?: boolean | undefined
}

export function TabsTrigger({ className, value, asChild = false, children, onMouseDown, onClick, onFocus, onKeyDown, ...props }: TabsTriggerProps) {
  const child = renderChild(asChild, children)
  const refused = useRef(false)
  return (
    <BaseTabs.Tab
      data-slot="tabs-trigger"
      data-state={useContext(SelectedTab) === value ? 'active' : 'inactive'}
      className={cx('fg-tabs__tab', className)}
      nativeButton={!child.render || child.render.type === 'button'}
      {...props}
      {...child}
      value={value}
      // A press selects on its focus or its click. An app that prevents the press refuses both.
      onMouseDown={(event) => {
        onMouseDown?.(event)
        refused.current = event.defaultPrevented
      }}
      onClick={(event) => {
        onClick?.(event)
        // A key's click has no press before it, and its detail is 0.
        if (refused.current && event.detail > 0) event.preventBaseUIHandler()
      }}
      onFocus={withVeto(onFocus)}
      onKeyDown={withVeto(onKeyDown)}
    />
  )
}

export interface TabsContentProps extends ComponentProps<'div'> {
  value: string
  /** Keeps the content drawn while another tab is open. Hide it yourself. */
  forceMount?: boolean | undefined
  /** Draws the single child as this part. */
  asChild?: boolean | undefined
}

export function TabsContent({ className, value, forceMount = false, asChild = false, children, ...props }: TabsContentProps) {
  const active = useContext(SelectedTab) === value
  const shown = active || forceMount
  if (asChild && !shown) return null
  return (
    <BaseTabs.Panel
      data-slot="tabs-content"
      data-state={active ? 'active' : 'inactive'}
      className={cx('fg-tabs__panel', className)}
      // A closed panel stays, empty, so its tab has something to name. It hides at once, where Base UI waits a frame.
      keepMounted
      hidden={!shown}
      inert={!shown}
      tabIndex={0}
      {...props}
      {...renderChild(asChild, shown ? children : null)}
      value={value}
    />
  )
}
