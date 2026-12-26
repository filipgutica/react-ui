'use client'

import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import type { ComponentProps } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'

import { cx } from '../lib/cx.js'
import { useControllable } from '../lib/use-controllable.js'
import { useGlide } from '../lib/use-glide.js'
import { useMergedRef } from '../lib/use-merged-ref.js'
import { useScrollStrip } from '../lib/use-scroll-strip.js'

const SelectedTab = createContext<string | undefined>(undefined)

export function Tabs({ className, value, defaultValue, onValueChange, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  const [selected, setSelected] = useControllable<string | undefined>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== undefined) onValueChange?.(next) },
  })
  // Radix reports one click twice, on the press and on the focus that follows, until the new value renders. An app that owns the
  // value may keep the old one, so it hears every attempt.
  const asked = useRef(selected)
  useLayoutEffect(() => { asked.current = selected })
  return (
    <SelectedTab value={selected}>
      <TabsPrimitive.Root
        data-slot="tabs"
        className={cx('fg-tabs', className)}
        {...props}
        value={selected ?? ''}
        onValueChange={(next) => {
          if (value === undefined && next === asked.current) return
          asked.current = next
          setSelected(next)
        }}
      />
    </SelectedTab>
  )
}

export interface TabsListProps extends ComponentProps<typeof TabsPrimitive.List> {
  label: string
  size?: 'sm' | 'md' | undefined
}

const selectedTab = '[role="tab"][aria-selected="true"]'

export function TabsList({ ref, className, label, size = 'md', ...props }: TabsListProps) {
  const value = useContext(SelectedTab)
  const list = useRef<HTMLDivElement>(null)
  useGlide({ container: list, value, selected: selectedTab })
  useScrollStrip({ strip: list, current: selectedTab, value })
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      aria-label={label}
      data-size={size}
      className={cx('fg-tabs__list fg-scroll-slim', className)}
      {...props}
      ref={useMergedRef(ref, list)}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cx('fg-tabs__tab', className)} {...props} />
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cx('fg-tabs__panel', className)} {...props} />
}
