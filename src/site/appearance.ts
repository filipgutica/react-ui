'use client'

import { useLayoutEffect } from 'react'

import { createStoredChoice } from '../lib/stored-choice.js'
import { useMediaQuery } from '../lib/use-media-query.js'
import { applySiteAppearance, SITE_APPEARANCE_KEY } from './appearance-boot.js'
import type { SiteAppearance, SiteAppearanceChoice } from './appearance-boot.js'

const stored = createStoredChoice<SiteAppearanceChoice>({ key: SITE_APPEARANCE_KEY, values: ['system', 'light', 'dark'], fallback: 'system' })

export interface SiteAppearanceOptions {
  /** Sets `data-theme` on `<html>`. Turn it off when your page sets it. */
  applyToRoot?: boolean | undefined
}

/** The choice that every site in the family shares, and the appearance it gives on this device. */
export const useSiteAppearance = ({ applyToRoot = true }: SiteAppearanceOptions = {}): {
  choice: SiteAppearanceChoice
  appearance: SiteAppearance
  chooseAppearance: (choice: SiteAppearanceChoice) => void
} => {
  const choice = stored.useChoice()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  useLayoutEffect(() => {
    // While a server's page hydrates, `choice` is still System. The stored one keeps what the boot script applied.
    if (applyToRoot) applySiteAppearance({ root: document.documentElement, choice: stored.read() })
  }, [applyToRoot, choice])
  return { choice, appearance: choice === 'system' ? (prefersDark ? 'dark' : 'light') : choice, chooseAppearance: stored.choose }
}
