import type { ComponentProps } from 'react'

import { cx } from '../lib/cx.js'

export interface CoverageStripProps extends Omit<ComponentProps<'svg'>, 'children' | 'values'> {
  /** One value for each period, oldest first: `true` when its data came, `false` when it is missing, and `null` when none was due. */
  values: readonly (boolean | null)[]
  /** What the strip covers, such as "North, 1 to 28 March". A screen reader hears it with the counts. */
  label: string
}

/** Which periods sent their data. A full bar came, a short one is missing, and a blank was not due. List the missing periods as text on the page. */
export function CoverageStrip({ className, values, label, ...props }: CoverageStripProps) {
  const due = values.filter(value => value !== null).length
  const came = values.filter(Boolean).length
  return (
    <svg data-slot="coverage-strip" role="img" aria-label={due ? `${label}, ${came} of ${due} recorded` : `${label}, none due`} viewBox={`0 0 ${Math.max(1, values.length)} 10`} preserveAspectRatio="none" className={cx('fg-coverage-strip', className)} {...props}>
      {values.map((value, index) => value === null
        ? null
        : <rect key={index} x={index + 0.12} width={0.76} y={value ? 0 : 7} height={value ? 10 : 3} data-missing={value ? undefined : ''} />)}
    </svg>
  )
}
