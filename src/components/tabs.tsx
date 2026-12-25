'use client'

import type { ComponentProps } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'

import { cx } from '../lib/cx.js'

export function Tabs({ className, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cx('fg-tabs', className)} {...props} />
}

export interface TabsListProps extends ComponentProps<typeof TabsPrimitive.List> {
  label: string
  size?: 'sm' | 'md' | undefined
}

export function TabsList({ className, label, size = 'md', ...props }: TabsListProps) {
  return <TabsPrimitive.List data-slot="tabs-list" aria-label={label} data-size={size} className={cx('fg-tabs__list', className)} {...props} />
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cx('fg-tabs__tab', className)} {...props} />
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cx('fg-tabs__panel', className)} {...props} />
}
