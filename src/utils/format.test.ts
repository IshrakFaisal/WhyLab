import { describe, expect, it } from 'vitest'
import { formatCurrent, formatErrorPercent, formatQuantity, formatShare } from './format'

describe('formatShare', () => {
  it.each([
    [560, 11_200, '5.0%'],
    [388, 11_200, '3.5%'],
    [11_200, 11_200, '100%'],
    [0, 11_200, '0%'],
    [11_199, 11_200, '99.9%'], // never rounds up to full agreement
    [1, 11_200, 'under 0.1%'], // never rounds down to none
  ])('%d of %d is %s', (part, total, expected) => {
    expect(formatShare(part, total)).toBe(expected)
  })
})

describe('formatQuantity', () => {
  it.each([
    [10, '10'],
    [-10, '−10'],
    [0.1 + 0.2, '0.3'],
    [12.34567, '12.35'],
    [-0, '0'],
    [123456, '123,500'],
    [1.5e30, '1.5 × 10^30'],
    [1.5e-9, '1.5 × 10^-9'],
  ])('%d is %s', (value, expected) => {
    expect(formatQuantity(value)).toBe(expected)
  })
})

describe('formatErrorPercent', () => {
  it('does not show a failing point as exactly at the tolerance', () => {
    expect(formatErrorPercent({ holds: false, difference: 1, relativeError: 0.0501 }, 0.05)).toBe('just over 5%')
    expect(formatErrorPercent({ holds: true, difference: 1, relativeError: 0.0499 }, 0.05)).toBe('5%')
    expect(formatErrorPercent({ holds: false, difference: 1, relativeError: 0.5 }, 0.05)).toBe('50%')
  })

  it.each([10.1, 1e200, Infinity])('keeps a huge error of %d readable', (relativeError) => {
    expect(formatErrorPercent({ holds: false, difference: 1, relativeError }, 0.05)).toBe('over 1,000%')
  })
})

describe('formatCurrent', () => {
  it.each([
    [0, '0.00'],
    [0.075, '0.075'],
    [0.6, '0.60'],
    [4, '4.00'],
  ])('%d A reads %s', (value, expected) => {
    expect(formatCurrent(value)).toBe(expected)
  })
})
