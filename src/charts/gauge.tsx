import { defaultFormat } from '../lib/format.js'

export interface GaugeProps {
  label: string
  /** What was measured. `null`, or anything that is not a finite number, is no data. 0 is a value. */
  value: number | null | undefined
  min?: number | undefined
  /** The limit. When it is the same as `min`, such as a limit of zero, the arc stays empty. It cannot be below `min`. */
  max: number
  /** Writes the value and both ends of the range, such as "40 GB". */
  formatValue?: ((value: number) => string) | undefined
}

/** A half circle, as a line that its dashes fill. */
const ARC = 'M8 50A42 42 0 0 1 92 50'
/** The most characters that fit in the arc at full size, two gauges to a row on a small phone. */
const LONG = 7

/**
 * One measured number against its limit. The number, the limit, and a value past either end are text, so the arc is never
 * the only way to read them. It judges nothing: no colour means good or bad. It draws on a server.
 */
export function Gauge({ label, value, min = 0, max, formatValue = defaultFormat }: GaugeProps) {
  if (!(Number.isFinite(min) && Number.isFinite(max) && max >= min)) throw new RangeError(`Gauge needs a finite max that is not below min; got ${min} to ${max}.`)
  const measured = typeof value === 'number' && Number.isFinite(value) ? value : null
  const text = measured === null ? 'No data' : formatValue(measured)
  const past = measured === null ? undefined : measured > max ? 'above' : measured < min ? 'below' : undefined
  const from = min === 0 ? '' : `from ${formatValue(min)} to `
  const range = past === 'above' ? `above ${formatValue(max)}` : past === 'below' ? `below ${formatValue(min)}` : min === 0 ? `of ${formatValue(max)}` : `${formatValue(min)} to ${formatValue(max)}`
  // With no room between its ends, a range has no share to fill.
  const scaled = measured !== null && max > min
  const inside = measured === null ? min : Math.min(max, Math.max(min, measured))
  const says = measured === null ? 'no data' : past ? `${text}, ${range}` : from ? `${text}, ${from}${formatValue(max)}` : `${text} ${range}`
  return (
    <div
      data-slot="gauge"
      data-range={past}
      className="fg-gauge"
      // A meter needs a number and a range, so a gauge without one of them is a picture that says what it has.
      {...!scaled
        ? { role: 'img', 'aria-label': `${label}: ${says}` }
        : { role: 'meter', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': inside, 'aria-valuetext': says }}
    >
      <span className="fg-gauge__label">{label}</span>
      <svg className="fg-gauge__plot" viewBox="0 0 100 55" aria-hidden="true">
        <path className="fg-gauge__track" data-empty={measured === null ? '' : undefined} d={ARC} pathLength={100} />
        {/* A round cap on a dash of no length leaves a dot, which marks a zero. The gap is longer than the arc, or a second dot starts at its end. */}
        {!scaled || past === 'below' ? null : <path className="fg-gauge__fill" d={ARC} pathLength={100} strokeDasharray={`${((inside - min) / (max - min)) * 100} 200`} />}
        {past ? <path className="fg-gauge__past" d={past === 'above' ? 'M84.5 52.5H99.5' : 'M0.5 52.5H15.5'} /> : null}
      </svg>
      <span className="fg-gauge__value" data-empty={measured === null ? '' : undefined} data-long={text.length > LONG ? '' : undefined}>{text}</span>
      <span className="fg-gauge__range">{range}</span>
    </div>
  )
}
