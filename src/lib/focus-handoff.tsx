import { Component } from 'react'
import type { ReactNode } from 'react'

interface FocusHandoffProps {
  /** Names the version of the parts that shows. */
  version: string
  /** Whether focus is in the parts that a new version replaces. */
  hasFocus: () => boolean
  /** Focuses the part that took the place of the one that had focus. */
  handOff: () => void
  children: ReactNode
}

/** Keeps keyboard focus when one set of controls replaces another. A class, because only it can look before React removes the old set. */
export class FocusHandoff extends Component<FocusHandoffProps> {
  override getSnapshotBeforeUpdate(previous: FocusHandoffProps): boolean {
    return previous.version !== this.props.version && this.props.hasFocus()
  }

  override componentDidUpdate(_props: FocusHandoffProps, _state: unknown, hadFocus: boolean): void {
    // An element that stayed still has it.
    if (hadFocus && document.activeElement === document.body) this.props.handOff()
  }

  override render() { return this.props.children }
}
