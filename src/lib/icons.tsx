import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export const CheckIcon = () => <Icon><path d="M3.5 8.5l3 3 6-7" /></Icon>
export const CloseIcon = () => <Icon><path d="M4 4l8 8M12 4l-8 8" /></Icon>
export const SearchIcon = () => <Icon><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5 13.5 13.5" /></Icon>
// Three round dots: zero-length strokes with round caps.
export const MoreIcon = () => <Icon><path strokeWidth="3" d="M3 8h.01M8 8h.01M13 8h.01" /></Icon>
