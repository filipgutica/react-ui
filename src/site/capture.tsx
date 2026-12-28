'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '../components/dialog.js'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/tabs.js'
import { cx } from '../lib/cx.js'
import { MIN_FIT_SCALE } from '../lib/full-size.js'
import { ExpandIcon } from '../lib/icons.js'
import { useControllable } from '../lib/use-controllable.js'
import { useHydrated } from '../lib/use-hydrated.js'

export interface CaptureItem {
  id: string
  /** Names its tab. */
  label: string
  /**
   * The terminal's output as markup with one root element, such as `<pre class="term">`. It goes into the page as HTML,
   * with no escaping, so pass only markup that is checked in with your site. Never pass text from a reader or a network.
   */
  html: string
  /** The command that printed it, shown below it. */
  command?: string | undefined
}

export interface CaptureProps extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue'> {
  items: readonly CaptureItem[]
  /** Names the tabs. */
  label: string
  /** Comes before each item's id in the page, so that `#frame-<id>` opens its tab. */
  idPrefix?: string | undefined
  /** The id of the capture that shows. */
  value?: string | undefined
  /** The default is the first capture. */
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  /** Text below the command, such as what the capture shows. */
  renderCaption?: ((item: CaptureItem) => ReactNode) | undefined
}

/** Fits the capture to the width while its text stays readable. A narrower screen scrolls it at full size. */
function CaptureScreen({ html, label, fit, shown }: { html: string, label: string, fit: boolean, shown: boolean }) {
  const screen = useRef<HTMLDivElement>(null)
  const [fitted, setFitted] = useState<{ scale: number, height: number }>()
  // React writes the markup again for each new object, even for the same text.
  const markup = useMemo(() => ({ __html: html }), [html])

  useLayoutEffect(() => {
    const element = screen.current
    const capture = element?.firstElementChild
    if (!fit || !shown || !element || !(capture instanceof HTMLElement)) return
    const measure = () => {
      if (!element.clientWidth || !capture.offsetWidth) return
      const scale = Math.min(1, element.clientWidth / capture.offsetWidth)
      if (scale < MIN_FIT_SCALE) {
        setFitted(undefined)
        return
      }
      // A fitted capture cannot scroll, so it must not keep an offset from a narrower width.
      element.scrollLeft = 0
      const height = Math.ceil(capture.offsetHeight * scale) + element.offsetHeight - element.clientHeight
      setFitted(last => last?.scale === scale && last.height === height ? last : { scale, height })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    let width = 0
    const observer = new ResizeObserver((entries) => {
      width = entries.find(({ target }) => target === element)?.contentRect.width ?? width
      // As in useScrollStrip: with no width, a read would force a layout while WebKit waits for a stylesheet.
      if (width > 0) measure()
    })
    // The capture's own size changes when a web font loads.
    for (const target of [element, capture]) observer.observe(target)
    return () => observer.disconnect()
  }, [fit, html, shown])

  return (
    <div
      ref={screen}
      className="fg-capture__screen"
      role="region"
      aria-label={label}
      tabIndex={fitted ? undefined : 0}
      data-fit={fitted ? '' : undefined}
      style={fitted ? { height: fitted.height, '--fg-capture-scale': fitted.scale } as ComponentProps<'div'>['style'] : undefined}
      dangerouslySetInnerHTML={markup}
    />
  )
}

const hashTarget = (): HTMLElement | null => {
  try {
    return document.getElementById(decodeURIComponent(location.hash.slice(1)))
  } catch {
    // A malformed escape in the address names no element.
    return null
  }
}

/** Opens the capture that the address names, on load and when it changes, and brings the target back into view after the panel resizes. */
const useHashCapture = (state: { items: readonly CaptureItem[], idPrefix: string, activeId: string | undefined, select: (id: string) => void }): void => {
  const latest = useRef(state)
  useLayoutEffect(() => { latest.current = state })
  // Before the first paint, so a deep link never shows the first capture.
  useLayoutEffect(() => {
    const frames = [0, 0]
    // Tabs hide the other captures, which moves the page, so the browser's own jump lands in the wrong place.
    const align = (behavior: ScrollBehavior) => {
      frames.forEach(cancelAnimationFrame)
      frames[0] = requestAnimationFrame(() => {
        frames[1] = requestAnimationFrame(() => hashTarget()?.scrollIntoView({ behavior, block: 'start' }))
      })
    }
    const selectTarget = (): boolean => {
      const { items, idPrefix, activeId, select } = latest.current
      const target = hashTarget()
      const item = target && items.find(({ id }) => document.getElementById(`${idPrefix}${id}`)?.contains(target))
      if (!item || item.id === activeId) return false
      select(item.id)
      return true
    }
    // A press on a link follows the page's motion setting.
    const follow = () => { if (selectTarget()) align('auto') }
    selectTarget()
    if (location.hash) align('instant')
    window.addEventListener('hashchange', follow)
    window.addEventListener('popstate', follow)
    return () => {
      frames.forEach(cancelAnimationFrame)
      window.removeEventListener('hashchange', follow)
      window.removeEventListener('popstate', follow)
    }
  }, [])
}

/** Terminal output in a panel: a tab for each capture, its command and caption, and a full-size view. Without JavaScript it lists every capture. */
export function Capture({ className, items, label, idPrefix = 'frame-', value, defaultValue, onValueChange, renderCaption, ...props }: CaptureProps) {
  const id = useId()
  const hydrated = useHydrated()
  const [selected, setSelected] = useControllable<string | undefined>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== undefined) onValueChange?.(next) },
  })
  const active = items.find(item => item.id === selected) ?? items[0]
  useHashCapture({ items, idPrefix, activeId: active?.id, select: setSelected })

  const fullSize = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  // Kept while the viewer closes, so its content is still there to see.
  const [viewed, setViewed] = useState<CaptureItem>()
  const viewedMarkup = useMemo(() => ({ __html: viewed?.html ?? '' }), [viewed])
  const view = (item: CaptureItem) => {
    setViewed(item)
    setOpen(true)
  }

  const figure = (item: CaptureItem) => {
    const caption = renderCaption?.(item)
    return (
      <figure id={`${idPrefix}${item.id}`} className="fg-capture__figure">
        <div className="fg-capture__preview">
          <CaptureScreen html={item.html} label={`Terminal capture: ${item.label}`} fit={hydrated} shown={item === active} />
          {/* A larger target for a pointer. The Full size button does the same for the keyboard and a screen reader. */}
          {hydrated ? <button type="button" className="fg-capture__expand" tabIndex={-1} aria-hidden="true" title={`Open ${item.label} capture at full size`} onClick={() => view(item)} /> : null}
        </div>
        {item.command || caption
          ? (
              <figcaption className="fg-capture__caption">
                {item.command ? <code>{item.command}</code> : null}
                {caption}
              </figcaption>
            )
          : null}
      </figure>
    )
  }

  return (
    <>
      <div data-slot="capture" className={cx('fg-capture', className)} {...props}>
        {hydrated && active
          ? (
              <Tabs value={active.id} onValueChange={setSelected}>
                <TabsList label={label}>{items.map(item => <TabsTrigger key={item.id} value={item.id}>{item.label}</TabsTrigger>)}</TabsList>
                <button ref={fullSize} type="button" className="fg-capture__full fg-quiet-action" aria-haspopup="dialog" aria-label={`Expand ${active.label} capture at full size`} onClick={() => view(active)}>
                  <ExpandIcon />
                  <span className="fg-capture__full-label">Full size</span>
                </button>
                {/* Every capture stays in the page, so a link to one finds it. */}
                {items.map(item => <TabsContent key={item.id} value={item.id} forceMount hidden={item !== active} inert={item !== active}>{figure(item)}</TabsContent>)}
              </Tabs>
            )
          : items.map(item => (
              <section key={item.id} className="fg-capture__section" aria-labelledby={`${id}-${item.id}`}>
                <h3 id={`${id}-${item.id}`} className="fg-capture__heading">{item.label}</h3>
                {figure(item)}
              </section>
            ))}
      </div>
      {/* Outside the panel, whose palette is for the terminal. */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-variant="viewer" className="fg-capture-viewer" finalFocusRef={fullSize}>
          <DialogHeader><DialogTitle>{viewed?.label} capture</DialogTitle></DialogHeader>
          {/* The scroll region takes focus so the arrow keys pan it. */}
          <DialogBody role="region" tabIndex={0} aria-label={`${viewed?.label} capture`}>
            <div className="fg-capture__screen" dangerouslySetInnerHTML={viewedMarkup} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}
