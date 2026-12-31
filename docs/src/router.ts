import { useSyncExternalStore } from 'react'

export interface Route {
  page: 'home' | 'themes' | 'page-classes' | 'components' | 'sandbox' | 'examples' | 'not-found'
  slug: string
}

/** The anchors of the one-page site that came before this one. Links to them still work. */
const oldAnchors: Readonly<Record<string, string>> = {
  'tasks': '/examples/tasks',
  'task-actions': '/examples/task-actions',
  'stat-tiles': '/components/stat-card',
  'buttons': '/components/button',
  'fields': '/components/field',
  'choices': '/components/checkbox',
  'overlays': '/components/dialog',
  'status': '/components/alert',
  'structure': '/components/card',
}

export const parseRoute = (hash: string): Route => {
  const text = hash.replace(/^#/, '')
  const path = (Object.hasOwn(oldAnchors, text) ? oldAnchors[text]! : text).replace(/\/+$/, '')
  if (path === '') return { page: 'home', slug: '' }
  if (path === '/themes') return { page: 'themes', slug: '' }
  if (path === '/page-classes') return { page: 'page-classes', slug: '' }
  const [, page, slug] = /^\/(components|sandbox|examples)\/([a-z-]+)$/.exec(path) ?? []
  return page && slug ? { page: page as Route['page'], slug } : { page: 'not-found', slug: '' }
}

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export const useHash = (): string => useSyncExternalStore(subscribe, () => window.location.hash)
