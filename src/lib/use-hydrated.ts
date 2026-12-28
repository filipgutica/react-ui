import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * Whether a script runs the page: false on a server and while its markup hydrates, true from the first render in a browser.
 * A control that does nothing without JavaScript waits for it.
 */
export const useHydrated = (): boolean => useSyncExternalStore(subscribe, () => true, () => false)
