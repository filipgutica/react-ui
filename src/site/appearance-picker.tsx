'use client'

import type { ReactNode } from 'react'

import { SegmentedControl } from '../components/segmented-control.js'
import type { SegmentedControlProps } from '../components/segmented-control.js'
import { cx } from '../lib/cx.js'
import { useHydrated } from '../lib/use-hydrated.js'
import type { SiteAppearanceChoice } from './appearance-boot.js'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{children}</svg>
)

const choices = [
  { value: 'system', label: 'System theme', icon: <Icon><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></Icon> },
  { value: 'light', label: 'Light theme', icon: <Icon><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></Icon> },
  { value: 'dark', label: 'Dark theme', icon: <Icon><path d="M20.5 13.5A9 9 0 0 1 10.5 3a9 9 0 1 0 10 10.5Z" /></Icon> },
] as const

export interface SiteAppearancePickerProps extends Omit<SegmentedControlProps<SiteAppearanceChoice>, 'label' | 'items' | 'iconOnly' | 'variant' | 'defaultValue' | 'value'> {
  /** Names the group. */
  label?: string | undefined
  value: SiteAppearanceChoice
}

/** System, Light, and Dark. Give it the choice from `useSiteAppearance`. It needs JavaScript, so it shows once a script runs. */
export function SiteAppearancePicker({ className, label = 'Color theme', size = 'lg', ...props }: SiteAppearancePickerProps) {
  return <SegmentedControl {...props} label={label} items={choices} size={size} iconOnly className={cx('fg-site-appearance', !useHydrated() && 'fg-needs-script', className)} />
}
