'use client'

import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cx } from '../lib/cx.js'
import { ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from '../lib/icons.js'
import { Slot } from '../lib/slot.js'
import type { Tone } from '../lib/types.js'

export interface AlertProps extends ComponentProps<'div'> {
  tone?: Tone | undefined
}

export function Alert({ className, tone = 'neutral', ...props }: AlertProps) {
  return <div data-slot="alert" role={tone === 'danger' ? 'alert' : 'status'} data-tone={tone} className={cx('fg-alert', className)} {...props} />
}

export interface BadgeProps extends ComponentProps<'span'> {
  tone?: Tone | undefined
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return <span data-slot="badge" data-tone={tone} className={cx('fg-badge', className)} {...props} />
}

export interface ChangeProps extends ComponentProps<'span'> {
  /** Draws a triangle, and says "up" or "down" to a screen reader. Leave it out when nothing changed. */
  direction?: 'up' | 'down' | undefined
  /** Whether the change is good or bad, which is not its direction: a lower error rate is good. Leave it neutral when it is neither. */
  tone?: 'neutral' | 'good' | 'bad' | undefined
}

/** How a figure changed, such as "16.5%", in a small tinted chip beside it. */
export function Change({ className, direction, tone = 'neutral', children, ...props }: ChangeProps) {
  return (
    <span data-slot="change" data-tone={tone} className={cx('fg-change', className)} {...props}>
      {direction ? <><svg viewBox="0 0 8 6" aria-hidden="true"><path d={direction === 'up' ? 'M4 0L8 6H0Z' : 'M4 6L0 0H8Z'} /></svg><span className="fg-sr-only">{direction} </span></> : null}
      {children}
      {tone === 'neutral' ? null : <span className="fg-sr-only">, {tone === 'good' ? 'better' : 'worse'}</span>}
    </span>
  )
}

const statusIcons = { info: InfoIcon, success: SuccessIcon, warning: WarningIcon, danger: ErrorIcon }
const statusNames = { info: 'Note', success: 'OK', warning: 'Warning', danger: 'Error' }

export interface StatusLineProps extends ComponentProps<'p'> {
  tone: Exclude<Tone, 'neutral'>
}

/** The state of a page or a section in one sentence. An icon repeats the tone in its shape and its name. */
export function StatusLine({ className, tone, children, ...props }: StatusLineProps) {
  const Icon = statusIcons[tone]
  return (
    <p data-slot="status-line" data-tone={tone} className={cx('fg-status-line', className)} {...props}>
      <span role="img" aria-label={statusNames[tone]} className="fg-status-line__icon"><Icon /></span>
      <span>{children}</span>
    </p>
  )
}

export interface SurfaceProps extends ComponentProps<'section'> {
  padding?: 'none' | 'compact' | 'default' | undefined
  /** Draws the single child, such as an `article`, as the panel. */
  asChild?: boolean | undefined
}

/** A plain panel. For a title, actions, or a footer, use `Card`. */
export function Surface({ className, padding = 'default', asChild = false, ...props }: SurfaceProps) {
  const Comp = asChild ? Slot : 'section'
  return <Comp data-slot="surface" data-padding={padding} className={cx('fg-surface', className)} {...props} />
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card" className={cx('fg-card', className)} {...props} />
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cx('fg-card__header', className)} {...props} />
}

export interface CardTitleProps extends ComponentProps<'h3'> {
  /** Draws the single child, such as an `h2`, as the title. */
  asChild?: boolean | undefined
}

export function CardTitle({ className, asChild = false, ...props }: CardTitleProps) {
  const Comp = asChild ? Slot : 'h3'
  return <Comp data-slot="card-title" className={cx('fg-card__title', className)} {...props} />
}

export function CardActions({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-actions" className={cx('fg-card__actions', className)} {...props} />
}

export function CardBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-body" className={cx('fg-card__body', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cx('fg-card__footer', className)} {...props} />
}

export interface BreadcrumbItem {
  label: string
  /** The ancestor page's URL. The last item is the current page and needs none. */
  href?: string | undefined
}

export interface BreadcrumbsProps extends Omit<ComponentProps<'nav'>, 'children'> {
  items: readonly BreadcrumbItem[]
  label?: string | undefined
}

export function Breadcrumbs({ className, items, label = 'Breadcrumb', ...props }: BreadcrumbsProps) {
  return (
    <nav data-slot="breadcrumbs" aria-label={label} className={cx('fg-breadcrumbs', className)} {...props}>
      <ol className="fg-breadcrumbs__list">
        {items.map((item, index) => (
          <li key={index} className="fg-breadcrumbs__item">
            {index === items.length - 1
              ? <span className="fg-breadcrumbs__current" aria-current="page">{item.label}</span>
              : item.href === undefined ? <span>{item.label}</span> : <a className="fg-breadcrumbs__link" href={item.href}>{item.label}</a>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export interface ProgressProps extends Omit<ComponentProps<'div'>, 'children'> {
  label: string
  /** Null while the amount is unknown. */
  value: number | null
  max?: number | undefined
  /** The amount as a screen reader says it. Left out, it is a percentage. */
  getValueLabel?: ((value: number, max: number) => string) | undefined
}

const percentage = (value: number, max: number): string => `${Math.round((value / max) * 100)}%`

export function Progress({ className, label, value, max = 100, getValueLabel = percentage, ...props }: ProgressProps) {
  const limit = max > 0 ? max : 100
  const amount = value === null || !Number.isFinite(value) ? null : Math.min(limit, Math.max(0, value))
  const state = amount === null ? 'indeterminate' : amount === limit ? 'complete' : 'loading'
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={amount ?? undefined}
      aria-valuetext={amount === null ? undefined : getValueLabel(amount, limit)}
      data-state={state}
      className={cx('fg-progress', className)}
      {...props}
    >
      <div className="fg-progress__indicator" data-state={state} style={amount === null ? undefined : { transform: `translateX(-${100 - (amount / limit) * 100}%)` }} />
    </div>
  )
}

export interface ScoreProps extends Omit<ComponentProps<'span'>, 'children'> {
  score: number
  max?: number | undefined
}

export function Score({ className, score, max = 3, ...props }: ScoreProps) {
  const limit = Number.isInteger(max) && max > 0 ? max : 3
  const amount = Number.isFinite(score) ? Math.min(limit, Math.max(0, score)) : 0
  return (
    <span data-slot="score" className={cx('fg-score', className)} {...props}>
      <span className="fg-score__pips" aria-hidden="true">
        {Array.from({ length: limit }, (_, index) => <span key={index} className="fg-score__pip" data-filled={index < amount ? '' : undefined} />)}
      </span>
      <span className="fg-score__value">{amount}<span className="fg-score__max">/{limit}</span></span>
    </span>
  )
}

export interface FigureProps extends ComponentProps<'figure'> {
  caption?: ReactNode | undefined
  number?: number | undefined
}

export function Figure({ className, caption, number, children, ...props }: FigureProps) {
  const captionId = useId()
  const hasCaption = caption !== undefined || number !== undefined
  return (
    <figure data-slot="figure" className={cx('fg-figure', className)} {...props}>
      {/* Focusable, so a keyboard can scroll wide content. */}
      <div className="fg-figure__plate fg-scroll-slim" role="region" tabIndex={0} aria-labelledby={hasCaption ? captionId : undefined} aria-label={hasCaption ? undefined : 'Figure'}>{children}</div>
      {hasCaption
        ? (
            <figcaption id={captionId} className="fg-figure__caption">
              {number === undefined ? null : <span className="fg-figure__number">Figure {number}. </span>}
              {caption}
            </figcaption>
          )
        : null}
    </figure>
  )
}
