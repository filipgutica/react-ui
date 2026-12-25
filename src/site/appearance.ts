'use client'

import { useLayoutEffect } from 'react'

import { createStoredChoice } from '../lib/stored-choice.js'
import { useMediaQuery } from '../lib/use-media-query.js'

export type SiteAppearanceChoice = 'system' | 'light' | 'dark'
export type SiteAppearance = 'light' | 'dark'

/** Every site in the family shares this key, in either library, so it must not change. */
export const SITE_APPEARANCE_KEY = 'tool-site-theme'

const stored = createStoredChoice<SiteAppearanceChoice>({ key: SITE_APPEARANCE_KEY, values: ['system', 'light', 'dark'], fallback: 'system' })

/**
 * Applies the stored choice before the first paint. Serve it as a blocking script in the document's head,
 * from a file when your policy has no inline scripts.
 */
export const siteThemeBootScript = `(function () {
  var choice;
  try { choice = localStorage.getItem('${SITE_APPEARANCE_KEY}'); } catch (error) {}
  if (choice === 'light' || choice === 'dark') document.documentElement.dataset.theme = choice;
})();
`

/** Light and Dark set `data-theme`. System removes it, and the stylesheet then follows the device. */
export const applySiteAppearance = ({ root, choice }: { root: HTMLElement, choice: SiteAppearanceChoice }): void => {
  if (choice === 'system') delete root.dataset.theme
  else root.dataset.theme = choice
}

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
    if (applyToRoot) applySiteAppearance({ root: document.documentElement, choice })
  }, [applyToRoot, choice])
  return { choice, appearance: choice === 'system' ? (prefersDark ? 'dark' : 'light') : choice, chooseAppearance: stored.choose }
}
