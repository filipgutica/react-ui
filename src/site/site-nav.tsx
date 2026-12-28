'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent, MouseEvent, RefObject } from 'react'

import { Button } from '../components/button.js'
import { Switch } from '../components/choice.js'
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../components/dialog.js'
import { SearchField } from '../components/field.js'
import { cx } from '../lib/cx.js'
import { FocusHandoff } from '../lib/focus-handoff.js'
import { createStoredChoice } from '../lib/stored-choice.js'
import { useActiveSection } from '../lib/use-active-section.js'
import { useHydrated } from '../lib/use-hydrated.js'
import { useMediaQuery } from '../lib/use-media-query.js'

export interface SiteNavItem {
  label: string
  /** A page, or a `#id` section of this page, which is marked as the reader scrolls. */
  href: string
  /** Marks the page that is open. */
  current?: boolean | undefined
  /** Shows the label as code, such as a command or a file name. */
  code?: boolean | undefined
  /** More words that Find matches, such as other names for it. */
  terms?: string | undefined
}

export interface SiteNavGroup {
  label?: string | undefined
  items: readonly SiteNavItem[]
}

export interface SiteNavFind {
  /** Names the field, such as "Find a component". */
  label: string
  /** What a row is, for "No component matches". The default is "page". */
  noun?: string | undefined
}

export interface SiteNavProps extends Omit<ComponentProps<'aside'>, 'children'> {
  /** Names the navigation, and titles its drawer on phones. */
  label: string
  groups: readonly SiteNavGroup[]
  /**
   * The open page's sections, as `#id` links, for a navigation that holds the site's pages. They are the "On this page" list beside
   * `main` in `fg-site-docs`, and come first in the drawer.
   */
  contents?: readonly SiteNavGroup[] | undefined
  /** Adds a field that filters the rows, and the `/` key that focuses it. */
  find?: SiteNavFind | undefined
  /** What takes focus after the reader follows a page link in the drawer: the page's heading, with `tabIndex={-1}`. */
  destinationRef?: RefObject<HTMLElement | null> | undefined
}

// Every site in the family shares this key, as it does the appearance.
const shortcutChoice = createStoredChoice({ key: 'tool-site-shortcuts', values: ['on', 'off'] as const, fallback: 'on' })

const CONTENTS_LABEL = 'On this page'
const PHONE = '(max-width: 800px)'

const isPlainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
const isEditable = (target: EventTarget | null) => target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !== null

/** Scrolls only `box`, so the page never moves. */
const centre = (box: Element, row: Element) => {
  const around = box.getBoundingClientRect()
  const { top, bottom } = row.getBoundingClientRect()
  if (top < around.top || bottom > around.bottom) box.scrollTop += (top + bottom) / 2 - (around.top + around.bottom) / 2
}

const sectionOf = (href: string) => {
  const element = href.startsWith('#') ? document.getElementById(href.slice(1)) : null
  if (element && !element.hasAttribute('tabindex')) element.tabIndex = -1
  return element
}

const filterGroups = (groups: readonly SiteNavGroup[], query: string): SiteNavGroup[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return groups.flatMap((group) => {
    const items = group.items.filter((item) => {
      const text = `${item.label} ${group.label ?? ''} ${item.terms ?? ''}`.toLowerCase()
      return words.every(word => text.includes(word))
    })
    return items.length > 0 ? [{ ...group, items }] : []
  })
}

/** Says how many rows match, once the reader stops typing. */
function MatchCount({ id, query, count }: { id: string, query: string, count: number }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setText(!query ? '' : count === 0 ? 'No matches' : count === 1 ? '1 match' : `${count} matches`), 500)
    return () => clearTimeout(timer)
  }, [query, count])
  return <p id={id} role="status" className="fg-sr-only">{text}</p>
}

/** Keeps the current row of a list that scrolls beside the page in view, but never moves the list under the reader. */
const keepInView = (list: Element | null | undefined) => {
  const row = list?.querySelector('a[aria-current]')
  if (list && row && !list.matches(':hover') && !list.contains(document.activeElement)) centre(list, row)
}

interface NavGroupsProps {
  /** Comes before the ids of the group labels. */
  id: string
  groups: readonly SiteNavGroup[]
  current: SiteNavItem | undefined
  /** The heading that shows over the list. A group with the same label does not repeat it. */
  heading?: string | undefined
  onFollow: (href: string) => void
}

function NavGroups({ id, groups, current, heading, onFollow }: NavGroupsProps) {
  return groups.map((group, index) => {
    const labelId = `${id}-group-${index}`
    const repeats = group.label !== undefined && group.label === heading
    return (
      <div key={group.label ?? index} className="fg-site-rail__group" role={group.label ? 'group' : undefined} aria-label={repeats ? group.label : undefined} aria-labelledby={group.label && !repeats ? labelId : undefined}>
        {group.label && !repeats ? <span id={labelId} className="fg-site-rail__group-label">{group.label}</span> : null}
        <ul className="fg-site-rail__list">
          {group.items.map(item => (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={item !== current ? undefined : item.current ? 'page' : 'location'}
                onClick={(event) => { if (isPlainClick(event)) onFollow(item.href) }}
              >
                {item.code ? <code>{item.label}</code> : item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    )
  })
}

/** The open page's sections. `heading` shows the list's name, where nothing beside the list does. */
function Contents({ heading = false, ...groups }: Omit<NavGroupsProps, 'heading'> & { heading?: boolean }) {
  const labelId = `${groups.id}-label`
  return (
    <nav className="fg-site-contents__nav fg-site-links" aria-label={heading ? undefined : CONTENTS_LABEL} aria-labelledby={heading ? labelId : undefined}>
      {heading ? <p id={labelId} className="fg-site-rail__label">{CONTENTS_LABEL}</p> : null}
      <div className="fg-site-contents__rows fg-scroll-slim"><NavGroups {...groups} /></div>
    </nav>
  )
}

/** A site's pages, or a long page's sections. It is a column on wide screens, and a drawer at 800px and below. */
export function SiteNav({ className, label, groups, contents = [], find, destinationRef, ...props }: SiteNavProps) {
  const id = useId()
  const hydrated = useHydrated()
  const phone = useMediaQuery(PHONE)
  const shortcuts = shortcutChoice.useChoice() === 'on'
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  /** What takes focus when the drawer closes. The button that opens it does when this is not set. */
  const [arrival, setArrival] = useState<RefObject<HTMLElement | null>>()
  if (open && !phone) setOpen(false)
  const field = useRef<HTMLInputElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const openedBy = useRef<'pointer' | 'keyboard' | 'find'>('keyboard')

  const items = groups.flatMap(group => group.items)
  const sections = contents.flatMap(group => group.items)
  const active = useActiveSection({ targetIds: [...items, ...sections].flatMap(({ href }) => /^#[^/]/.test(href) ? [href.slice(1)] : []) })
  const current = items.find(item => item.current) ?? items.find(item => item.href === `#${active}`)
  const section = sections.find(item => item.href === `#${active}`)
  const shown = find ? filterGroups(groups, query) : groups
  const count = shown.reduce((sum, group) => sum + group.items.length, 0)

  const openDrawer = (by: typeof openedBy.current) => {
    openedBy.current = by
    setArrival(undefined)
    setOpen(true)
  }

  // A router draws the new page after the click or the popstate event. Focus must reach the new heading, not the old one.
  const closeAfterNavigation = useCallback(() => { setTimeout(() => setOpen(false), 50) }, [])

  // A tap leaves focus on the drawer, so no phone keyboard opens. A keyboard goes to the current row.
  useLayoutEffect(() => {
    const drawer = open ? content.current?.closest('dialog') : null
    if (!drawer) return
    const row = drawer.querySelector<HTMLElement>('a[aria-current]')
    const body = content.current?.parentElement
    if (row && body) centre(body, row)
    const target = openedBy.current === 'pointer' ? drawer : openedBy.current === 'find' || !row ? field.current ?? drawer : row
    target.focus({ preventScroll: true })
  }, [open])

  // Keeps the current row of the column in view, but never moves the list under the reader.
  useEffect(() => {
    if (!phone) keepInView(content.current?.querySelector('nav'))
  }, [current?.href, phone])
  const beside = useRef<HTMLDivElement>(null)
  const showSection = () => keepInView(beside.current?.querySelector('.fg-site-contents__rows'))
  useEffect(showSection, [section?.href, phone])
  // The row may have changed while the reader held the list. Focus settles after the event.
  const catchUp = () => { requestAnimationFrame(showSection) }
  // The list also shows, or gets shorter, when the width or height of the page changes.
  const hasBeside = sections.length > 0 && !(hydrated && phone)
  useEffect(() => {
    if (!hasBeside || !beside.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => { requestAnimationFrame(() => keepInView(beside.current?.querySelector('.fg-site-contents__rows'))) })
    observer.observe(beside.current)
    return () => observer.disconnect()
  }, [hasBeside])

  // The browser can apply the phone styles before React hears of the new width. That hides the list, and drops its focus.
  const hiddenWithFocus = useRef(false)
  useEffect(() => { hiddenWithFocus.current = false }, [phone])
  const hasFocus = () => (hiddenWithFocus.current && document.activeElement === document.body)
    || [toggle.current?.closest('.fg-site-rail'), content.current?.closest('.fg-site-rail'), beside.current?.parentElement]
      .some(part => part?.contains(document.activeElement))
  const handOff = () => (toggle.current ?? content.current?.querySelector<HTMLElement>('nav a') ?? field.current)?.focus({ preventScroll: true })

  // Back and Forward show a page that the reader did not pick here.
  useEffect(() => {
    if (!open) return
    const close = () => {
      setArrival(previous => previous ?? destinationRef)
      closeAfterNavigation()
    }
    window.addEventListener('popstate', close)
    return () => window.removeEventListener('popstate', close)
  }, [closeAfterNavigation, destinationRef, open])

  const hasFind = find !== undefined
  useEffect(() => {
    if (!hasFind || !shortcuts) return
    const focusFind = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || isEditable(event.target)) return
      // Another dialog owns the keyboard.
      const dialog = document.querySelector('dialog[open]')
      if (dialog && !dialog.contains(content.current)) return
      event.preventDefault()
      if (field.current) {
        field.current.focus({ preventScroll: true })
        field.current.select()
      } else {
        openedBy.current = 'find'
        setArrival(undefined)
        setOpen(true)
      }
    }
    document.addEventListener('keydown', focusFind)
    return () => document.removeEventListener('keydown', focusFind)
  }, [hasFind, shortcuts])

  const follow = (href: string) => {
    const section = sectionOf(href)
    if (!open) return
    setArrival(section ? { current: section } : destinationRef)
    if (section) setOpen(false)
    else closeAfterNavigation()
  }

  const onFindKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && !query && !open) event.currentTarget.blur()
    const first = content.current?.querySelector<HTMLAnchorElement>('nav a')
    if (!first || (event.key !== 'Enter' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    if (event.key === 'ArrowDown') {
      first.focus()
      return
    }
    first.click()
    // The page's own router moves focus for a page link.
    if (!open) sectionOf(first.getAttribute('href') ?? '')?.focus({ preventScroll: true })
  }

  const trigger = current ? `${label}: ${current.label}` : label
  const contentsRows = { groups: contents, current: section, onFollow: follow }
  // They leave the drawer while Find filters the pages.
  const drawerContents = phone && sections.length > 0 && !query.trim()

  const list = (
    <div ref={content} className="fg-site-rail__content" data-find={find ? '' : undefined}>
      {find
        ? (
            <div className="fg-site-find">
              {hydrated
                ? (
                    <>
                      <SearchField
                        ref={field}
                        label={find.label}
                        placeholder={find.label}
                        shortcut={shortcuts ? '/' : undefined}
                        spellCheck={false}
                        aria-describedby={`${id}-count`}
                        value={query}
                        onValueChange={setQuery}
                        onKeyDown={onFindKeyDown}
                      />
                      <MatchCount id={`${id}-count`} query={query.trim()} count={count} />
                    </>
                  )
                : null}
            </div>
          )
        : null}
      <nav className="fg-site-rail__nav fg-site-links fg-scroll-slim" aria-label={label}>
        {drawerContents ? <p className="fg-site-rail__label" aria-hidden="true">{label}</p> : null}
        <NavGroups id={id} groups={shown} current={current} heading={phone ? label : undefined} onFollow={follow} />
        {count === 0 && query
          ? (
              <div className="fg-site-find__empty">
                <p>No {find?.noun ?? 'page'} matches <q>{query.trim()}</q>.</p>
                <Button
                  variant="text"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    field.current?.focus()
                  }}
                >
                  Clear
                </Button>
              </div>
            )
          : null}
      </nav>
      {find && hydrated
        ? (
            <div className="fg-site-rail__foot">
              <Switch label="Single-key shortcuts" checked={shortcuts} onCheckedChange={on => shortcutChoice.choose(on ? 'on' : 'off')} />
            </div>
          )
        : null}
    </div>
  )

  const rail = (
    <aside data-slot="site-nav" aria-label={label} className={cx('fg-site-rail', className)} {...props}>
      {/* Until a script runs, CSS shows this at 800px and below in place of the column, whose rows it repeats.
        * The reader may open it before the page hydrates. */}
      {hydrated
        ? null
        : (
            <details className="fg-site-rail__menu" suppressHydrationWarning>
              <summary className="fg-button fg-site-rail__summary" data-variant="secondary" data-size="lg">{trigger}</summary>
              <nav className="fg-site-rail__nav fg-site-links" aria-label={label}><NavGroups id={`${id}-menu`} groups={groups} current={current} onFollow={follow} /></nav>
            </details>
          )}
      {phone
        ? (
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button ref={toggle} variant="secondary" size="lg" className="fg-site-rail__toggle" onClick={event => openDrawer(event.detail > 0 ? 'pointer' : 'keyboard')}>
                  {trigger}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" tabIndex={-1} className="fg-site-rail__drawer" finalFocusRef={arrival ?? toggle}>
                <SheetHeader><SheetTitle>{label}</SheetTitle></SheetHeader>
                <SheetBody>
                  {drawerContents ? <Contents id={`${id}-drawer-contents`} heading {...contentsRows} /> : null}
                  {list}
                </SheetBody>
              </SheetContent>
            </Sheet>
          )
        : list}
    </aside>
  )
  return (
    <FocusHandoff version={`${hydrated} ${phone}`} hasFocus={hasFocus} handOff={handOff}>
      {rail}
      {hasBeside
        ? (
            // CSS shows one of the two, by the width of the frame, so the list needs no script.
            <div className="fg-site-contents">
              <details className="fg-site-contents__menu" suppressHydrationWarning>
                <summary className="fg-button fg-site-rail__summary" data-variant="secondary" data-size="lg">{hydrated && section ? `${CONTENTS_LABEL}: ${section.label}` : CONTENTS_LABEL}</summary>
                <Contents id={`${id}-contents-menu`} {...contentsRows} />
              </details>
              <div ref={beside} className="fg-site-contents__beside" onPointerLeave={catchUp} onBlur={(event) => { hiddenWithFocus.current = event.target.getClientRects().length === 0 && matchMedia(PHONE).matches; catchUp() }}>
                <Contents id={`${id}-contents`} heading {...contentsRows} />
              </div>
            </div>
          )
        : null}
    </FocusHandoff>
  )
}
