'use client'

import { useEffect, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import type { CodeLanguage, CodeToken } from '../lib/highlight.js'
import { CheckIcon, CopyIcon, WrapIcon } from '../lib/icons.js'
import { useClipboardCopy } from '../lib/use-clipboard-copy.js'
import { useHydrated } from '../lib/use-hydrated.js'

const languages = new Map<string, CodeLanguage>([
  ['tsx', 'tsx'], ['ts', 'typescript'], ['typescript', 'typescript'],
  ['jsx', 'jsx'], ['js', 'javascript'], ['javascript', 'javascript'],
  ['json', 'json'], ['css', 'css'], ['html', 'html'], ['yaml', 'yaml'], ['yml', 'yaml'],
  ['bash', 'bash'], ['sh', 'bash'], ['shell', 'bash'],
])

export interface CodeBlockProps extends Omit<ComponentProps<'div'>, 'children' | 'title'> {
  /** The source. Copy copies it exactly. */
  code: string
  /** Colours the code, and shows in the header. An unknown language stays plain. */
  language?: string | undefined
  /** A file name for the header. It also names the code for a screen reader. */
  title?: string | undefined
  copyable?: boolean | undefined
  lineNumbers?: boolean | undefined
  /** Wraps long lines at the start. The reader can change it, except on a compact block. */
  wrap?: boolean | undefined
  /** `compact` is for one command, with Copy beside it. `embedded` has no frame, for source inside one. */
  variant?: 'default' | 'compact' | 'embedded' | undefined
  /** Your own controls, before Wrap lines and Copy. */
  actions?: ReactNode | undefined
}

export function CodeBlock({
  className, code, language = 'text', title, copyable = true, lineNumbers = false, wrap = false, variant = 'default', actions, ...props
}: CodeBlockProps) {
  const name = language.trim().toLowerCase()
  const grammar = languages.get(name)
  const [colored, setColored] = useState<{ code: string, grammar: CodeLanguage, lines: CodeToken[][] }>()
  useEffect(() => {
    if (!grammar) return
    let current = true
    // Loaded on demand, so an app without a code block never downloads it. Without it the code stays plain.
    import('../lib/highlight.js')
      .then(({ highlight }) => highlight(code, grammar))
      .then((lines) => { if (current) setColored({ code, grammar, lines }) }, () => {})
    return () => { current = false }
  }, [code, grammar])
  const lines: CodeToken[][] = colored?.code === code && colored.grammar === grammar
    ? colored.lines
    : code.split('\n').map(content => [{ content }])

  const [wrapping, setWrapping] = useState(wrap)
  const [lastWrap, setLastWrap] = useState(wrap)
  if (wrap !== lastWrap) {
    setLastWrap(wrap)
    setWrapping(wrap)
  }
  const compact = variant === 'compact'
  const wrapped = compact ? wrap : wrapping

  const { copied, copy } = useClipboardCopy('code')
  // Until a script runs, the buttons keep their room and nothing else, so the code does not move when they appear. With scripts off, CSS gives them none.
  const action = cx('fg-code-block__action fg-quiet-action', !useHydrated() && 'fg-needs-script')
  const [error, setError] = useState('')

  const shell = grammar === 'bash'
  const command = variant === 'embedded' ? false : compact ? shell || name === 'text' : shell && !title
  const hasHeader = variant === 'default' || !compact || copyable || Boolean(actions)

  return (
    <div
      data-slot="code-block"
      data-variant={variant}
      data-command={command ? '' : undefined}
      data-wrap={wrapped ? '' : undefined}
      className={cx('fg-code-block', className)}
      {...props}
    >
      {hasHeader
        ? (
            <div className="fg-code-block__header">
              {variant === 'default'
                ? (
                    <>
                      <span className="fg-code-block__title">{title || language}</span>
                      {title ? <span className="fg-code-block__language">{language}</span> : null}
                    </>
                  )
                : null}
              <div className="fg-code-block__actions">
                {actions}
                {compact
                  ? null
                  : (
                      <button type="button" className={action} aria-label="Wrap lines" title="Wrap lines" aria-pressed={wrapping} onClick={() => setWrapping(!wrapping)}>
                        <WrapIcon />
                      </button>
                    )}
                {copyable
                  ? (
                      <button
                        type="button"
                        className={action}
                        data-copied={copied ? '' : undefined}
                        data-text={variant === 'default' ? '' : undefined}
                        aria-label="Copy code"
                        title={variant === 'default' ? undefined : 'Copy code'}
                        onClick={() => {
                          setError('')
                          void copy(code).then(setError)
                        }}
                      >
                        {copied ? <CheckIcon /> : <CopyIcon />}
                        {variant === 'default' ? <span>Copy</span> : null}
                      </button>
                    )
                  : null}
              </div>
            </div>
          )
        : null}
      {/* Focusable, so a keyboard can scroll long code. */}
      <pre className="fg-code-block__pre fg-scroll-slim" tabIndex={0} aria-label={title || `${language} code`}>
        <code>
          {lines.map((line, index) => (
            <span key={index} className="fg-code-block__line">
              {lineNumbers ? <span className="fg-code-block__number" aria-hidden="true">{index + 1}</span> : null}
              <span className="fg-code-block__text">
                {line.map(({ content, color }, part) => <span key={part} style={color ? { color } : undefined}>{content}</span>)}
                {index < lines.length - 1 ? '\n' : ''}
              </span>
            </span>
          ))}
        </code>
      </pre>
      <span role="status" className={error ? 'fg-code-block__error' : 'fg-sr-only'}>{error || (copied ? 'Code copied.' : '')}</span>
    </div>
  )
}
