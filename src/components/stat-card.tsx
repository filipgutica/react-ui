'use client'

import { cloneElement, useContext } from 'react'
import type { ComponentProps, ElementType, HTMLAttributes, MouseEventHandler, PointerEvent, ReactElement, ReactNode, Ref } from 'react'

import { cx } from '../lib/cx.js'
import { defaultFormat } from '../lib/format.js'
import { PeriodReaderContext, usePeriodReader } from '../lib/read-period.js'
import { Slot } from '../lib/slot.js'
import { isValue, placeOf } from '../lib/trend.js'
import { Sparkline } from './sparkline.js'
import type { SparklineProps } from './sparkline.js'

/** A grid of cards. Their sparklines that have the same `labels` read the same period together. */
export function StatCards({ className, ...props }: ComponentProps<'div'>) {
  return <PeriodReaderContext value={usePeriodReader()}><div data-slot="stat-cards" className={cx('fg-stat-cards', className)} {...props} /></PeriodReaderContext>
}

export interface StatCardSparkline extends Pick<SparklineProps, 'values' | 'label' | 'kind'> {
  /** One short date for each value, such as "Mar 6". With them, the value and its date show under a pointer or a finger. */
  labels?: readonly string[] | undefined
  /** Writes the value that shows, such as "$403". */
  formatValue?: ((value: number) => string) | undefined
}

/** The sparkline, and the value and date of the period nearest to the pointer. */
const ReadableTrend = ({ labels, formatValue = defaultFormat, ...trend }: StatCardSparkline & { labels: readonly string[] }) => {
  const { values, kind = 'line' } = trend
  const own = usePeriodReader()
  const { period, read } = useContext(PeriodReaderContext) ?? own
  const key = JSON.stringify(labels)
  const index = period?.labels === key && period.index < values.length ? period.index : undefined
  const date = index === undefined ? undefined : labels[index]

  const onPointer = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    if (!box.width || !values.length) return
    const place = (event.clientX - box.left) / box.width
    // A line's periods run from edge to edge, and each bar has its own share of the width.
    const nearest = kind === 'bar' ? Math.floor(place * values.length) : Math.round(place * (values.length - 1))
    read({ labels: key, index: Math.max(0, Math.min(nearest, values.length - 1)) })
  }

  let readout: ReactNode = null
  if (index !== undefined && date !== undefined) {
    const value = values[index]
    const { left, top } = placeOf({ values, kind, index })
    // It moves back by the share of its own width that it moves along, so it stays inside at any width.
    readout = (
      <span className="fg-stat-card__readout" aria-hidden="true" data-below={top !== null && top < 45 ? '' : undefined} style={{ left: `${left}%`, transform: `translateX(-${left}%)` }}>
        <span className="fg-stat-card__read">{isValue(value) ? formatValue(value) : 'No data'}</span>{' '}
        <span className="fg-stat-card__date">{date}</span>
      </span>
    )
  }
  return (
    <span
      className="fg-stat-card__plot"
      onPointerDown={onPointer}
      onPointerMove={onPointer}
      // A finger leaves when it lifts, and what it chose stays to be read.
      onPointerLeave={(event) => { if (event.pointerType !== 'touch') read(null) }}
      // The browser took the finger to scroll the page.
      onPointerCancel={() => read(null)}
    >
      <Sparkline {...trend} marked={date === undefined ? undefined : index} />
      {readout}
    </span>
  )
}

const Trend = ({ labels, formatValue, ...trend }: StatCardSparkline) =>
  labels ? <ReadableTrend {...trend} labels={labels} formatValue={formatValue} /> : <Sparkline {...trend} />

export interface StatCardProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'children'> {
  label: string
  value: ReactNode
  unit?: string | undefined
  /** A `Change`, before the context. */
  change?: ReactNode | undefined
  /** A line that says what the number means. */
  context?: ReactNode | undefined
  /** The figure by period, drawn at the foot of the card. Without a value in it, the card has no sparkline. */
  sparkline?: StatCardSparkline | undefined
  icon?: ReactNode | undefined
  /** Draws a link to the records the card counts. */
  href?: string | undefined
  /** Draws a button, such as a filter for the list below. With `asChild` it goes to the child. */
  onClick?: MouseEventHandler<HTMLElement> | undefined
  /** Marks the page a link opens, or the filter a button has on. */
  current?: boolean | undefined
  /** Draws the single childless child, such as a router link, as the card. */
  asChild?: boolean | undefined
  children?: ReactElement | undefined
  ref?: Ref<HTMLElement> | undefined
}

const isShown = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false && node !== ''
/** The name of a link or a button reads as one string, so its parts need a pause. */
const Pause = () => <span className="fg-sr-only">, </span>

/**
 * One headline figure: its label, value, change, and what it is against, with an optional sparkline. A pointer reads the
 * sparkline's values. A keyboard and a screen reader cannot, so put a chart or a table with the same values on the page.
 */
export function StatCard({ className, label, value, unit, change, context, sparkline, icon, href, onClick, current, asChild = false, children, ...props }: StatCardProps) {
  const isLink = asChild || href !== undefined
  const isButton = !isLink && onClick !== undefined
  const Term: ElementType = isLink || isButton ? 'span' : 'dt'
  const Detail: ElementType = isLink || isButton ? 'span' : 'dd'
  const pause = isLink || isButton ? <Pause /> : null
  const content = (
    <>
      <Term className="fg-stat-card__label">{label}{icon}</Term>
      {pause}
      <Detail className="fg-stat-card__value">{value}{unit ? <>{' '}<span className="fg-stat-card__unit">{unit}</span></> : null}</Detail>
      {isShown(change) || isShown(context) ? <>{pause}<Detail className="fg-stat-card__context">{change}{isShown(change) && isShown(context) ? ' ' : null}{isShown(context) ? <span>{context}</span> : null}</Detail></> : null}
      {sparkline?.values.some(isValue) ? <>{pause}<Detail className="fg-stat-card__trend"><Trend {...sparkline} /></Detail></> : null}
    </>
  )
  const Comp: ElementType = asChild ? Slot : href !== undefined ? 'a' : isButton ? 'button' : 'dl'
  return (
    <Comp
      data-slot="stat-card"
      className={cx('fg-stat-card', className)}
      data-interactive={isLink || isButton ? '' : undefined}
      href={href}
      type={isButton ? 'button' : undefined}
      onClick={onClick}
      aria-current={isLink && current ? 'page' : undefined}
      aria-pressed={isButton ? current : undefined}
      {...props}
    >
      {asChild && children ? cloneElement(children, undefined, content) : content}
    </Comp>
  )
}
