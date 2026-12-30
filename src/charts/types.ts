import type { ReactNode } from 'react'

// The public types. They import nothing from Recharts, whose own types fail in an app with `exactOptionalPropertyTypes` that checks its libraries.

/**
 * One plotted series. Its slot sets its colour and the shape of its mark: `--color-series-1` and a dot, `-2` and a
 * square, `-3` and a diamond. The slot defaults to the series' position; fix it when a filter can hide other series,
 * so each series keeps its look.
 */
export interface ChartSeries<K extends string> {
  key: K
  label: string
  slot?: 1 | 2 | 3 | undefined
  /** Draws it in grey under the others, for what the reader compares with, such as the period before. */
  quiet?: boolean | undefined
}

/** One point on the category axis, such as a week, with a value per series. `null` or a missing key is a gap; 0 is a value. */
export type ChartRow<K extends string> = { label: string } & { [P in K]?: number | null | undefined }

export interface ChartBaseProps<K extends string> {
  title: string
  /** Heading level of the title. */
  headingLevel?: 2 | 3 | undefined
  /** The one figure the chart is about, large under the title, such as a total. */
  value?: ReactNode | undefined
  /** One muted line under `value`, such as "+26 vs prior 7 days". */
  context?: ReactNode | undefined
  /** A definition or a method note, behind an information icon beside the title. */
  info?: ReactNode | undefined
  data: readonly ChartRow<NoInfer<K>>[]
  /** Up to three series. With none, or with no rows, the chart shows its title and "No data to show." */
  series: readonly ChartSeries<K>[]
  /** Formats values on the axis, legend, tooltip, and data table. */
  formatValue?: ((value: number) => string) | undefined
  /** The unit, for the data table's caption, such as "Tokens". */
  unit?: string | undefined
  /** One short sentence under the legend. */
  note?: ReactNode | undefined
  /** Names the first column of View data, such as "Week". */
  categoryLabel?: string | undefined
}
