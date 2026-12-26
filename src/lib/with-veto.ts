import type { SyntheticEvent } from 'react'
import type { BaseUIEvent } from '@base-ui/react/types'

/** The caller's own handler, which stops what the control would do next when it calls `preventDefault`. */
export const withVeto = <E extends SyntheticEvent>(handler: ((event: E) => void) | undefined) => (event: E): void => {
  handler?.(event)
  if (event.defaultPrevented) (event as BaseUIEvent<E>).preventBaseUIHandler()
}
