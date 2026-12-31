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
export const CopyIcon = () => <Icon><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></Icon>
export const WrapIcon = () => <Icon><path d="M2.5 4h11M2.5 8h9a2 2 0 0 1 0 4H8.5M10 10.5 8.5 12l1.5 1.5M2.5 12h3" /></Icon>
export const ChevronIcon = () => <Icon><path d="m4 6 4 4 4-4" /></Icon>
export const ExpandIcon = () => <Icon><path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.5 6.5M2.5 13.5l4-4" /></Icon>
/** Points up. Styles turn it for a descending sort. */
export const SortIcon = () => <Icon><path d="M8 13V3M4 7l4-4 4 4" /></Icon>
export const InfoIcon = () => <Icon><circle cx="8" cy="8" r="5.5" /><path d="M8 7.5v3M8 5.25h.01" /></Icon>
export const TableIcon = () => <Icon><path d="M2.5 3.5h11v9h-11zM2.5 6.5h11M6.5 6.5v6" /></Icon>
export const SuccessIcon = () => <Icon><circle cx="8" cy="8" r="5.5" /><path d="m5.5 8.25 1.75 1.75 3.25-3.75" /></Icon>
export const WarningIcon = () => <Icon><path d="M8 2.75 14 13H2L8 2.75ZM8 6.75v2.75M8 11.25h.01" /></Icon>
export const ErrorIcon = () => <Icon><circle cx="8" cy="8" r="5.5" /><path d="m6.25 6.25 3.5 3.5M9.75 6.25l-3.5 3.5" /></Icon>
