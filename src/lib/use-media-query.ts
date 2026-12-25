import { useCallback, useSyncExternalStore } from 'react'

/** Whether a media query matches. False on the server and while hydrating. */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback((notify: () => void) => {
    const media = matchMedia(query)
    media.addEventListener('change', notify)
    return () => media.removeEventListener('change', notify)
  }, [query])
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false)
}
