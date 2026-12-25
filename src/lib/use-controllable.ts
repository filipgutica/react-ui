import { useState } from 'react'

/** State that the caller owns when `value` is set, and the component owns otherwise. */
export const useControllable = <T>({ value, defaultValue, onChange }: {
  value: T | undefined
  defaultValue: T
  onChange: ((next: T) => void) | undefined
}): readonly [T, (next: T) => void] => {
  const [inner, setInner] = useState(defaultValue)
  const set = (next: T): void => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  return [value === undefined ? inner : value, set]
}
