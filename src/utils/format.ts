import type { Comparison } from '../engine/truth-map/truth-map'

const MINUS = '−'

/** Four significant figures, with a power of ten for very large or small values. */
export function formatQuantity(value: number): string {
  if (value === 0) return '0'
  const sign = value < 0 ? MINUS : ''
  const size = Math.abs(value)
  if (size >= 1e6 || size < 1e-3) {
    const [digits = '', exponent = ''] = size.toExponential(3).split('e')
    return `${sign}${Number(digits)} × 10^${Number(exponent)}`
  }
  return sign + size.toLocaleString('en-US', { maximumSignificantDigits: 4 })
}

/** Ammeter reading, to a thousandth of an ampere. Trailing zeros go, but two decimals stay. */
export function formatCurrent(amperes: number): string {
  return amperes.toFixed(3).replace(/0$/, '')
}

/** Three significant figures, so a hot coil reads 6.63 Ω. */
export function formatResistance(ohms: number): string {
  return String(Number(ohms.toPrecision(3)))
}

/** One decimal place, without rounding up to "all" or down to "none". */
export function formatShare(part: number, total: number): string {
  if (part === 0) return '0%'
  if (part === total) return '100%'
  const percent = (100 * part) / total
  return percent < 0.1 ? 'under 0.1%' : `${Math.min(percent, 99.9).toFixed(1)}%`
}

/** Relative error as a percentage. A point just past the tolerance is not shown as exactly on it. */
export function formatErrorPercent({ holds, relativeError }: Comparison, tolerance: number): string {
  if (relativeError > 10) return 'over 1,000%'
  const rounded = Number((100 * relativeError).toFixed(1))
  const limit = 100 * tolerance
  return !holds && rounded === limit ? `just over ${limit}%` : `${formatQuantity(rounded)}%`
}

/** A measurement, to a thousandth of its unit, so rounding inside the computer never shows. */
export const formatReading = (value: number) => formatQuantity(Number(value.toFixed(3)))
