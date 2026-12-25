import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { CodeBlock } from './code-block.js'

export interface ExampleProps extends ComponentProps<'figure'> {
  /** The source under the preview. Copy copies it exactly. */
  code: string
  /** As for `CodeBlock`. */
  language?: string | undefined
  /** A line below the frame. */
  caption?: ReactNode | undefined
}

/** A live preview above the source that draws it. `children` is the preview. */
export function Example({ className, code, language = 'text', caption, children, ...props }: ExampleProps) {
  return (
    <figure data-slot="example" className={cx('fg-example', className)} {...props}>
      <div className="fg-example__frame">
        <div className="fg-example__stage">{children}</div>
        <CodeBlock code={code} language={language} title="Example source" variant="embedded" />
      </div>
      {caption ? <figcaption className="fg-figure__caption">{caption}</figcaption> : null}
    </figure>
  )
}
