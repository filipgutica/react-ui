export const WIDTH = 100
export const HEIGHT = 24

export const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const round = (value: number) => Number(value.toFixed(2))

/**
 * The runs of two or more values as a line and as the area under it, and the values with a gap on both sides as points.
 * A line shows a shape and has no axis, so its scale starts below its lowest value. It never starts below zero for that,
 * and a small change stays small.
 */
export const plotLine = (values: readonly (number | null)[]) => {
  const present = values.filter(isValue)
  const [least, most] = [Math.min(...present), Math.max(...present)]
  const low = !present.length ? 0 : least <= 0 ? least : Math.max(0, least - Math.max((most - least) / 2, most / 5))
  const span = Math.max(0, most) - low || 1
  const y = (value: number) => round(HEIGHT - ((value - low) / span) * HEIGHT)
  const x = (index: number) => values.length > 1 ? round((index / (values.length - 1)) * WIDTH) : WIDTH / 2
  let [line, area, points] = ['', '', '']
  values.forEach((value, index) => {
    if (!isValue(value)) return
    const [follows, leads] = [isValue(values[index - 1]), isValue(values[index + 1])]
    if (!follows && !leads) {
      points += `M${x(index)} ${y(value)}h0`
      return
    }
    line += `${follows ? 'L' : 'M'}${x(index)} ${y(value)}`
    area += `${follows ? '' : `M${x(index)} ${HEIGHT}`}L${x(index)} ${y(value)}${leads ? '' : `V${HEIGHT}Z`}`
  })
  // Zero shows only when the line crosses it, or when there is no line.
  return { x, y, line, area, points, zero: !present.length ? HEIGHT : least < 0 ? y(0) : null }
}

const barX = (index: number, count: number) => round(((index + 0.5) / count) * WIDTH)
/** One stroke for each value, from the base to just under its round cap. A measured zero is a stub, and a gap is empty. */
export const plotBars = (values: readonly (number | null)[]) => {
  const most = Math.max(0, ...values.filter(isValue)) || 1
  return values.map((value, index) => isValue(value) ? `M${barX(index, values.length)} ${HEIGHT}v${round(-(Math.max(0, value) / most) * (HEIGHT - 4))}` : '')
}
/** Narrower bars for more of them. The styles give each a share of the width, so they stay apart in a narrow card. */
export const density = (count: number) => [8, 16, 31, 92, 184].findIndex(most => count <= most) + 1 || 6

/** Where a period is in the drawing, as shares of its width and height. A bar and a gap have no height to mark. */
export const placeOf = ({ values, kind, index }: { values: readonly (number | null)[]; kind: 'line' | 'bar'; index: number }) => {
  if (kind === 'bar') return { left: barX(index, values.length), top: null }
  const { x, y } = plotLine(values)
  const value = values[index]
  return { left: x(index), top: isValue(value) ? (y(value) / HEIGHT) * 100 : null }
}
