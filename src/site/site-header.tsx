'use client'

import { useEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { ChevronIcon } from '../lib/icons.js'
import { useScrollStrip } from '../lib/use-scroll-strip.js'
import { SiteAppearancePicker } from './appearance-picker.js'
import { useSiteAppearance } from './appearance.js'
import { loadSiteProjects, SITE_PROJECTS, SITE_PROJECTS_URL, withCurrentProject } from './projects.js'
import type { SiteProject, SiteProjectId } from './projects.js'

export interface SiteLink {
  label: string
  href: string
  /** Marks the page that is open. */
  current?: boolean | undefined
}

export interface SiteHeaderProps extends Omit<ComponentProps<'header'>, 'children'> {
  /** This site's id in the project list. The project menu marks it as current. */
  project: SiteProjectId | (string & {})
  /** Links beside the appearance picker, six at most. */
  links?: readonly SiteLink[] | undefined
  /** Where the project menu loads the shared list. `null` keeps the built-in list and requests nothing. */
  projectsUrl?: string | null | undefined
  /** Replaces the appearance picker. */
  children?: ReactNode | undefined
}

function SharedAppearancePicker() {
  const { choice, chooseAppearance } = useSiteAppearance()
  return <SiteAppearancePicker value={choice} onValueChange={chooseAppearance} />
}

/** A native disclosure, so it works before JavaScript loads. */
function ProjectMenu({ project, projectsUrl }: { project: string, projectsUrl: string | null }) {
  const [projects, setProjects] = useState<readonly SiteProject[]>(SITE_PROJECTS)
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (!projectsUrl) return
    let current = true
    void loadSiteProjects(projectsUrl).then((list) => { if (current && list) setProjects(list) })
    return () => { current = false }
  }, [projectsUrl])

  const close = () => { if (menu.current) menu.current.open = false }
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) close()
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const shown = withCurrentProject(projects, project)
  const label = shown.find(({ id }) => id === project)?.label ?? project
  return (
    <details
      ref={menu}
      // The reader may open it before the page hydrates.
      suppressHydrationWarning
      className="fg-site-projects"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return
        close()
        event.currentTarget.querySelector('summary')?.focus()
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <summary className="fg-site-projects__trigger fg-quiet-action" aria-label={`Project: ${label}`}>
        <span>{label}</span>
        <ChevronIcon />
      </summary>
      <nav className="fg-site-projects__menu fg-site-links" aria-label="Projects">
        {shown.map(({ id, label, href }) => <a key={id} href={href} aria-current={id === project ? 'page' : undefined}>{label}</a>)}
      </nav>
    </details>
  )
}

/** The header that every site in the family shares: the project menu, the site's links, and the appearance picker. */
export function SiteHeader({ className, project, links = [], projectsUrl = SITE_PROJECTS_URL, children, ...props }: SiteHeaderProps) {
  const strip = useRef<HTMLElement>(null)
  useScrollStrip({ strip, current: '[aria-current]', value: links.find(({ current }) => current)?.href, slack: 12 })
  return (
    <header data-slot="site-header" className={cx('fg-site-header', className)} {...props}>
      <div className="fg-site-header__inner">
        <ProjectMenu project={project} projectsUrl={projectsUrl} />
        <div className="fg-site-header__end">
          {links.length > 0
            ? (
                <nav ref={strip} className="fg-site-header__links fg-site-links" aria-label="Site links">
                  {links.map(({ label, href, current }) => <a key={href} href={href} aria-current={current ? 'page' : undefined} data-label={label}>{label}</a>)}
                </nav>
              )
            : null}
          {children ?? <SharedAppearancePicker />}
        </div>
      </div>
    </header>
  )
}
