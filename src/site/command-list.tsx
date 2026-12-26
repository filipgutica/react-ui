'use client'

import { useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { CheckIcon, CopyIcon } from '../lib/icons.js'
import { useClipboardCopy } from '../lib/use-clipboard-copy.js'

export interface CommandItem {
  command: string
  description?: ReactNode | undefined
}

function CopyCommand({ command, onResult }: { command: string, onResult: (result: { text: string, failed: boolean }) => void }) {
  const { copied, copy } = useClipboardCopy('command')
  return (
    <button
      type="button"
      className="fg-command-list__copy fg-quiet-action"
      aria-label={`Copy ${command}`}
      title={`Copy ${command}`}
      onClick={() => {
        onResult({ text: '', failed: false })
        void copy(command).then(error => onResult({ text: error || `${command} copied.`, failed: Boolean(error) }))
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  )
}

export interface CommandListProps extends Omit<ComponentProps<'div'>, 'children'> {
  items: readonly CommandItem[]
  copyable?: boolean | undefined
  commandHeader?: string | undefined
  descriptionHeader?: string | undefined
}

/** A table of commands and what they do. On phones each description goes under its command. */
export function CommandList({ className, items, copyable = true, commandHeader = 'Command', descriptionHeader = 'What it does', ...props }: CommandListProps) {
  const [result, setResult] = useState({ text: '', failed: false })
  return (
    <div data-slot="command-list" className={cx('fg-command-list fg-scroll-slim', className)} {...props}>
      <table className="fg-command-list__table">
        <thead>
          <tr>
            <th scope="col">{commandHeader}</th>
            <th scope="col">{descriptionHeader}</th>
            {copyable ? <td /> : null}
          </tr>
        </thead>
        <tbody>
          {items.map(({ command, description }) => (
            <tr key={command}>
              <td className="fg-command-list__command"><code>{command}</code></td>
              <td className="fg-command-list__description">{description}</td>
              {copyable ? <td className="fg-command-list__action"><CopyCommand command={command} onResult={setResult} /></td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      <span role="status" className={result.failed ? 'fg-command-list__error' : 'fg-sr-only'}>{result.text}</span>
    </div>
  )
}
