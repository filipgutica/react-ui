'use client'

import { createContext, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, CSSProperties, MouseEvent, PointerEvent, ReactNode, RefObject } from 'react'
import { Slot } from 'radix-ui'

import { cx } from '../lib/cx.js'
import { CloseIcon } from '../lib/icons.js'
import { useControllable } from '../lib/use-controllable.js'

interface DialogState {
  open: boolean
  setOpen: (open: boolean) => void
  triggerRef: RefObject<HTMLButtonElement | null>
  titleId: string
  descriptionId: string
  described: boolean
  setDescribed: (described: boolean) => void
}

const DialogContext = createContext<DialogState | null>(null)

const useDialog = (part: string): DialogState => {
  const dialog = useContext(DialogContext)
  if (!dialog) throw new Error(`${part} must be inside a Dialog or a Sheet`)
  return dialog
}

export interface DialogProps {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  children?: ReactNode | undefined
}

export function Dialog({ open: openProp, defaultOpen = false, onOpenChange, children }: DialogProps) {
  const [open, setOpen] = useControllable({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [described, setDescribed] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  return (
    <DialogContext value={{ open, setOpen, triggerRef, titleId: `${id}-title`, descriptionId: `${id}-description`, described, setDescribed }}>
      {children}
    </DialogContext>
  )
}

export interface DialogButtonProps extends ComponentProps<'button'> {
  /** Draws the single child, such as a `Button`, as this button. */
  asChild?: boolean | undefined
}

export function DialogTrigger({ asChild = false, onClick, ...props }: DialogButtonProps) {
  const { open, setOpen, triggerRef } = useDialog('DialogTrigger')
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="dialog-trigger"
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        triggerRef.current = event.currentTarget
        setOpen(true)
      }}
    />
  )
}

export function DialogClose({ asChild = false, onClick, ...props }: DialogButtonProps) {
  const { setOpen } = useDialog('DialogClose')
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="dialog-close"
      type="button"
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setOpen(false)
      }}
    />
  )
}

/** The room the on-screen keyboard leaves, as CSS properties that a bottom sheet reads. */
const useKeyboardRoom = (enabled: boolean): CSSProperties | undefined => {
  const [room, setRoom] = useState<CSSProperties>()
  useEffect(() => {
    const viewport = window.visualViewport
    if (!enabled || !viewport) return
    const measure = () => {
      // A pinch zoom also shrinks the visual viewport, and the sheet must not follow it.
      setRoom(viewport.scale > 1.01
        ? undefined
        : {
            '--fg-dialog-height': `${viewport.height}px`,
            '--fg-dialog-inset': `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`,
          } as CSSProperties)
    }
    measure()
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    return () => {
      viewport.removeEventListener('resize', measure)
      viewport.removeEventListener('scroll', measure)
    }
  }, [enabled])
  return enabled ? room : undefined
}

export interface DialogContentProps extends Omit<ComponentProps<'dialog'>, 'open'> {
  showCloseButton?: boolean | undefined
  /** The close button's accessible name. */
  closeLabel?: string | undefined
  /** Keeps a bottom sheet above the on-screen keyboard. Set it for a form. */
  avoidKeyboard?: boolean | undefined
  /** What takes focus on open. The default is the first control in the dialog. `autoFocus` has no effect in one. */
  initialFocusRef?: RefObject<HTMLElement | null> | undefined
  /** What takes focus on close. The default is the trigger, or what had focus before the dialog opened. */
  finalFocusRef?: RefObject<HTMLElement | null> | undefined
}

/**
 * A native modal `<dialog>`. The browser traps focus and makes the page behind it inert, and nothing here
 * writes a style element, so it works under a strict `style-src`.
 */
function Modal({
  ref, children, showCloseButton = true, closeLabel = 'Close', avoidKeyboard = false, initialFocusRef, finalFocusRef, style,
  onCancel, onClose, onKeyDown, onPointerDown, onClick, ...props
}: DialogContentProps) {
  const { open, setOpen, triggerRef, titleId, descriptionId, described } = useDialog('DialogContent')
  const dialog = useRef<HTMLDialogElement>(null)
  const before = useRef<HTMLElement>(null)
  const pressedOutside = useRef(false)
  // Read at the moment focus moves, so a changed target never closes and reopens the dialog.
  const targets = useRef({ initialFocusRef, finalFocusRef })
  useLayoutEffect(() => { targets.current = { initialFocusRef, finalFocusRef } })
  // Stays true while a sheet slides out, so its content is still there to see.
  const [present, setPresent] = useState(open)
  if (open && !present) setPresent(true)
  const room = useKeyboardRoom(avoidKeyboard && present)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the element comes and goes with `present`
  useImperativeHandle(ref, () => dialog.current as HTMLDialogElement, [present])

  const focus = useMemo(() => ({
    enter: () => {
      if (document.activeElement instanceof HTMLElement) before.current = document.activeElement
      dialog.current?.showModal()
      targets.current.initialFocusRef?.current?.focus()
    },
    leave: (element: HTMLDialogElement) => {
      element.close()
      const target = targets.current.finalFocusRef?.current ?? triggerRef.current ?? before.current
      if (target?.isConnected) target.focus({ preventScroll: true })
    },
  }), [triggerRef])

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element || !present) return
    if (open) {
      if (!element.open) focus.enter()
      return
    }
    let current = true
    const finish = () => {
      if (!current) return
      if (element.open) focus.leave(element)
      setPresent(false)
    }
    const animations = element.getAnimations?.() ?? []
    if (animations.length === 0) finish()
    else void Promise.allSettled(animations.map(animation => animation.finished)).then(finish)
    return () => { current = false }
  }, [focus, open, present])

  // A dialog removed while open, such as by a route change, still gives focus back.
  useLayoutEffect(() => {
    const element = dialog.current
    return () => { if (element?.open) focus.leave(element) }
  }, [focus, present])

  if (!present) return null

  const isOutside = ({ target, currentTarget, clientX, clientY }: PointerEvent<HTMLDialogElement> | MouseEvent<HTMLDialogElement>): boolean => {
    if (target !== currentTarget) return false
    const box = currentTarget.getBoundingClientRect()
    return clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={described ? descriptionId : undefined}
      data-closing={open ? undefined : ''}
      {...props}
      style={{ ...room, ...style }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        // Ask to close here, so the browser never closes a dialog that the app wants to keep open.
        if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
      }}
      onCancel={(event) => {
        onCancel?.(event)
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        setOpen(false)
      }}
      onClose={(event) => {
        onClose?.(event)
        const element = event.currentTarget
        if (event.target !== element || !open || element.open) return
        // The browser forced it shut, as Android's Back can. Show it again and let the app decide.
        element.showModal()
        setOpen(false)
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        pressedOutside.current = isOutside(event)
      }}
      onClick={(event) => {
        onClick?.(event)
        // A drag that starts inside and ends on the backdrop leaves the dialog open.
        if (pressedOutside.current && isOutside(event)) setOpen(false)
        pressedOutside.current = false
      }}
    >
      {children}
      {showCloseButton
        ? <button type="button" className="fg-dialog__close fg-quiet-action" aria-label={closeLabel} onClick={() => setOpen(false)}><CloseIcon /></button>
        : null}
    </dialog>
  )
}

/** The dialog: centred on wide screens, and a bottom sheet on phones. It must hold a `DialogTitle`. */
export function DialogContent({ className, showCloseButton = true, ...props }: DialogContentProps) {
  return <Modal data-slot="dialog-content" data-close-button={showCloseButton ? '' : undefined} className={cx('fg-dialog fg-scroll-slim', className)} showCloseButton={showCloseButton} {...props} />
}

export interface SheetContentProps extends DialogContentProps {
  /** The edge it slides in from. Use `left` for navigation. */
  side?: 'top' | 'right' | 'bottom' | 'left' | undefined
}

export function SheetContent({ className, side = 'right', ...props }: SheetContentProps) {
  return <DialogContent data-slot="sheet-content" data-side={side} className={cx('fg-sheet', className)} {...props} />
}

export interface DialogHeaderProps extends ComponentProps<'div'> {
  /** An action before the title, such as Cancel. */
  start?: ReactNode | undefined
  /** An action after the title, such as Save. Set `showCloseButton={false}` on the content with it. */
  end?: ReactNode | undefined
}

/** Stays in view while the body scrolls. */
export function DialogHeader({ className, start, end, children, ...props }: DialogHeaderProps) {
  return (
    <div data-slot="dialog-header" className={cx('fg-dialog__header', className)} {...props}>
      {start}
      <div className="fg-dialog__heading">{children}</div>
      {end}
    </div>
  )
}

export function DialogTitle({ className, ...props }: ComponentProps<'h2'>) {
  const { titleId } = useDialog('DialogTitle')
  return <h2 data-slot="dialog-title" className={cx('fg-dialog__title', className)} {...props} id={titleId} />
}

export function DialogDescription({ className, ...props }: ComponentProps<'p'>) {
  const { descriptionId, setDescribed } = useDialog('DialogDescription')
  useLayoutEffect(() => {
    setDescribed(true)
    return () => setDescribed(false)
  }, [setDescribed])
  return <p data-slot="dialog-description" className={cx('fg-dialog__description', className)} {...props} id={descriptionId} />
}

export function DialogBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-body" className={cx('fg-dialog__body fg-scroll-slim', className)} {...props} />
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-footer" className={cx('fg-dialog__footer', className)} {...props} />
}

export {
  Dialog as Sheet,
  DialogBody as SheetBody,
  DialogClose as SheetClose,
  DialogDescription as SheetDescription,
  DialogFooter as SheetFooter,
  DialogHeader as SheetHeader,
  DialogTitle as SheetTitle,
  DialogTrigger as SheetTrigger,
}
