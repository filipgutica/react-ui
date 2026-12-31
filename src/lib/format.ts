/** Two decimals, or two digits for a value that would otherwise read as zero. */
export const defaultFormat = (value: number): string =>
  value.toLocaleString('en-US', value !== 0 && Math.abs(value) < 0.01 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 2 })
