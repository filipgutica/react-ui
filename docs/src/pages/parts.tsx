import { createContext, use } from 'react'
import type { ReactNode, RefObject } from 'react'

/** The heading of the page that is open. Focus goes there after the reader picks a page. */
export const HeadingContext = createContext<RefObject<HTMLHeadingElement | null> | null>(null)

export function PageHeader({ title, summary, detail, action }: { title: string, summary?: ReactNode, detail?: string, action?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1 ref={use(HeadingContext)} tabIndex={-1}>{title}</h1>
        {summary ? <p>{summary}</p> : null}
        {detail ? <code className="page-header__detail">{detail}</code> : null}
      </div>
      {action}
    </header>
  )
}

export function Section({ id, title, intro, children }: { id: string, title: string, intro?: ReactNode, children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {intro ? <p>{intro}</p> : null}
      {children}
    </section>
  )
}
