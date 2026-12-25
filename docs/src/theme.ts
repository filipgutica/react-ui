import catppuccin from '@filipgutica/design-system/themes/catppuccin.css?url&no-inline'
import copper from '@filipgutica/design-system/themes/copper.css?url&no-inline'
import fern from '@filipgutica/design-system/themes/fern.css?url&no-inline'
import github from '@filipgutica/design-system/themes/github.css?url&no-inline'
import iris from '@filipgutica/design-system/themes/iris.css?url&no-inline'
import lagoon from '@filipgutica/design-system/themes/lagoon.css?url&no-inline'
import lapis from '@filipgutica/design-system/themes/lapis.css?url&no-inline'
import { useLayoutEffect, useState } from 'react'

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
export type ThemeId = typeof themes[number]['id']

const KEY = 'react-ui-docs-theme'

const readTheme = (): ThemeId => {
  try {
    const stored = localStorage.getItem(KEY)
    return themes.find(({ id }) => id === stored)?.id ?? 'graphite-indigo'
  } catch {
    return 'graphite-indigo'
  }
}

export const useDocsTheme = (): readonly [ThemeId, (id: ThemeId) => void] => {
  const [theme, setTheme] = useState(readTheme)
  useLayoutEffect(() => {
    const href = themes.find(({ id }) => id === theme)?.href
    if (!href) return
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href })
    document.head.append(link)
    return () => link.remove()
  }, [theme])
  const choose = (id: ThemeId) => {
    setTheme(id)
    try {
      localStorage.setItem(KEY, id)
    } catch {
      // Storage can be unavailable. The theme then lasts for the visit.
    }
  }
  return [theme, choose]
}
