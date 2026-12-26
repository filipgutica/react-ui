'use client'

import { createContext, useContext, useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { SearchIcon } from '../lib/icons.js'
import type { ControlSize } from '../lib/types.js'
import { useControllable } from '../lib/use-controllable.js'
import { Kbd } from './kbd.js'

const FieldContext = createContext<{ controlId: string, helpId: string | undefined, invalid: boolean } | null>(null)

interface ControlAria {
  id?: string | undefined
  'aria-describedby'?: string | undefined
  'aria-invalid'?: ComponentProps<'input'>['aria-invalid'] | undefined
}

/** The id and ARIA props of a control, joined with those of the `Field` around it. */
export const useFieldControl = ({ id, invalid, ...aria }: ControlAria & { invalid?: boolean | undefined }): ControlAria => {
  const field = useContext(FieldContext)
  return {
    id: field?.controlId ?? id,
    'aria-describedby': [aria['aria-describedby'], field?.helpId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': invalid || field?.invalid || aria['aria-invalid'] || undefined,
  }
}

export interface FieldProps extends ComponentProps<'div'> {
  label: ReactNode
  /** A format or a limit. The error replaces it. */
  description?: ReactNode | undefined
  /** What to fix. It also marks the control invalid. */
  error?: ReactNode | undefined
  /** The control's id. The field makes one when it is not set. */
  id?: string | undefined
}

/** Labels the one control inside it and links its description or error. */
export function Field({ className, label, description, error, id, children, ...props }: FieldProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const help = error || description
  const helpId = help ? `${controlId}-help` : undefined
  return (
    <FieldContext value={{ controlId, helpId, invalid: Boolean(error) }}>
      <div data-slot="field" className={cx('fg-field', className)} {...props}>
        <label className="fg-field__label" htmlFor={controlId}>{label}</label>
        {children}
        {help ? <p id={helpId} className={error ? 'fg-field__error' : 'fg-field__description'}>{help}</p> : null}
      </div>
    </FieldContext>
  )
}

export interface InputProps extends Omit<ComponentProps<'input'>, 'size'> {
  size?: ControlSize | undefined
  invalid?: boolean | undefined
}

export function Input({ className, size = 'md', invalid, ...props }: InputProps) {
  return <input data-slot="input" type="text" {...props} {...useFieldControl({ ...props, invalid })} data-size={size} className={cx('fg-input', className)} />
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  invalid?: boolean | undefined
}

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return <textarea data-slot="textarea" {...props} {...useFieldControl({ ...props, invalid })} className={cx('fg-textarea fg-scroll-slim', className)} />
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'size'> {
  size?: ControlSize | undefined
  invalid?: boolean | undefined
}

/** A native select, so phones show their own picker where the browser cannot style one. */
export function Select({ className, size = 'md', invalid, ...props }: SelectProps) {
  return <select data-slot="select" {...props} {...useFieldControl({ ...props, invalid })} data-size={size} className={cx('fg-select', className)} />
}

export interface SearchFieldProps extends Omit<InputProps, 'type' | 'value' | 'defaultValue'> {
  /** Names the search, such as "Search tasks". The magnifier stands in for a visible label. */
  label: string
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  /** The key that focuses the field, such as "/". The field shows it while empty. The page listens for the key. */
  shortcut?: string | undefined
}

export function SearchField({ className, style, label, size = 'md', value, defaultValue = '', onValueChange, shortcut, onChange, onKeyDown, ...props }: SearchFieldProps) {
  const [query, setQuery] = useControllable({ value, defaultValue, onChange: onValueChange })
  return (
    <div data-slot="search-field" className={cx('fg-search', className)} style={style}>
      <SearchIcon />
      <Input
        aria-label={label}
        aria-keyshortcuts={shortcut}
        enterKeyHint="search"
        autoComplete="off"
        {...props}
        type="search"
        size={size}
        value={query}
        onChange={(event) => {
          onChange?.(event)
          setQuery(event.currentTarget.value)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          // Chromium clears a search field on Escape and other browsers do not.
          if (event.key !== 'Escape' || event.defaultPrevented || !query) return
          event.preventDefault()
          setQuery('')
        }}
      />
      {shortcut && !query ? <Kbd aria-hidden="true">{shortcut}</Kbd> : null}
    </div>
  )
}
