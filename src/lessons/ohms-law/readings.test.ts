import { describe, expect, it } from 'vitest'
import { addReading, combine, firstMismatch, isSteady, type Reading, seriesByLength } from './readings'

const reading = (voltage: number, length: number): Reading => ({
  voltage,
  length,
  current: voltage / length,
  material: 'nichrome',
})
const notebook = [1.5, 3, 6, 12].map((v) => reading(v, 10)).concat([3, 6, 12].map((v) => reading(v, 20)))

describe('addReading', () => {
  it('replaces a repeat of the same conditions and keeps voltages in order', () => {
    const list = [12, 3, 6, 3].reduce<Reading[]>((all, v) => addReading(all, reading(v, 10)), [])
    expect(list.map((r) => r.voltage)).toEqual([3, 6, 12])
  })
})

describe('finding the steady combination', () => {
  it.each([
    ['+', false],
    ['-', false],
    ['*', false],
    ['/', true],
  ] as const)('V %s I is steady within one coil length: %s', (operator, steady) => {
    for (const series of seriesByLength(notebook)) {
      expect(isSteady(series.readings.map((r) => combine(operator, r)))).toBe(steady)
    }
  })

  it('V / I gives 10 for the 10 cm coil and 20 for the 20 cm coil', () => {
    expect(seriesByLength(notebook).map((s) => [s.length, combine('/', s.readings[0]!)])).toEqual([
      [10, 10],
      [20, 20],
    ])
  })
})

describe('firstMismatch', () => {
  it.each(['I*R', 'R*I'])('%s matches every reading', (rule) => {
    expect(firstMismatch(rule, notebook)).toBeNull()
  })

  it.each(['I+R', 'I-R', 'I/R', 'R/I', 'R-I'])('%s fails and returns the failing reading', (rule) => {
    const mismatch = firstMismatch(rule, notebook)
    expect(mismatch).not.toBeNull()
    expect(mismatch!.predicted).not.toBeCloseTo(mismatch!.reading.voltage, 2)
  })
})
