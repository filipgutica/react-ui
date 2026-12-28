import catppuccin from '@filipgutica/design-system/themes/catppuccin.css?url&no-inline'
import copper from '@filipgutica/design-system/themes/copper.css?url&no-inline'
import fern from '@filipgutica/design-system/themes/fern.css?url&no-inline'
import github from '@filipgutica/design-system/themes/github.css?url&no-inline'
import iris from '@filipgutica/design-system/themes/iris.css?url&no-inline'
import lagoon from '@filipgutica/design-system/themes/lagoon.css?url&no-inline'
import lapis from '@filipgutica/design-system/themes/lapis.css?url&no-inline'
import { applySiteAppearance, useSiteAppearance } from '@filipgutica/react-ui/site'
import { applySemanticTheme, isNormalizedTheme } from '@filipgutica/react-ui/theme'
import type { NormalizedTheme } from '@filipgutica/react-ui/theme'
import { useEffect, useLayoutEffect, useState } from 'react'

/** The design system's themes. The first is the one that tokens.css holds, so it needs no file of its own. */
export const themes = [
  { id: 'graphite-indigo', label: 'Graphite Indigo', href: undefined },
  { id: 'catppuccin', label: 'Catppuccin', href: catppuccin },
  { id: 'copper', label: 'Copper', href: copper },
  { id: 'fern', label: 'Fern', href: fern },
  { id: 'github', label: 'GitHub', href: github },
  { id: 'iris', label: 'Iris', href: iris },
  { id: 'lagoon', label: 'Lagoon', href: lagoon },
  { id: 'lapis', label: 'Lapis', href: lapis },
] as const
/** A design system's theme, or the VS Code theme that the reader pasted. */
export type ThemeId = typeof themes[number]['id'] | 'pasted'

const KEY = 'react-ui-docs-theme'
const PASTED_KEY = 'react-ui-docs-pasted-theme'

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be unavailable. The theme then lasts for the visit.
  }
}

const readPasted = (): NormalizedTheme | null => {
  try {
    const stored: unknown = JSON.parse(read(PASTED_KEY) ?? 'null')
    return isNormalizedTheme(stored) ? stored : null
  } catch {
    return null
  }
}

export interface DocsTheme {
  theme: ThemeId
  chooseTheme: (id: ThemeId) => void
  /** The last VS Code theme that the reader pasted. */
  pasted: NormalizedTheme | null
  pasteTheme: (theme: NormalizedTheme) => void
}

/** `page` is the open page's address. */
export const useDocsTheme = (page: string): DocsTheme => {
  const [pasted, setPasted] = useState(readPasted)
  const [theme, setTheme] = useState<ThemeId>(() => {
    const stored = read(KEY)
    if (stored === 'pasted' && pasted) return stored
    return themes.find(({ id }) => id === stored)?.id ?? 'graphite-indigo'
  })
  const { choice } = useSiteAppearance({ applyToRoot: false })
  // A pasted theme is light or dark by itself, so a new appearance ends it.
  const [lastChoice, setLastChoice] = useState(choice)
  if (choice !== lastChoice) {
    setLastChoice(choice)
    if (theme === 'pasted') setTheme('graphite-indigo')
  }
  useEffect(() => { store(KEY, theme) }, [theme])

  useLayoutEffect(() => {
    const href = themes.find(({ id }) => id === theme)?.href
    if (!href) return
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href })
    document.head.append(link)
    return () => link.remove()
  }, [theme])

  // The header and some examples set data-theme when they mount or change. This runs after them, and `page` runs it on each page.
  useLayoutEffect(() => {
    const root = document.documentElement
    const own = theme === 'pasted' ? pasted : null
    applySemanticTheme({ root, theme: own })
    if (!own) applySiteAppearance({ root, choice })
  }, [choice, page, pasted, theme])

  return {
    theme,
    chooseTheme: setTheme,
    pasted,
    pasteTheme: (next) => {
      setPasted(next)
      store(PASTED_KEY, JSON.stringify(next))
      setTheme('pasted')
    },
  }
}
