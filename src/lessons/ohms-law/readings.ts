import type { Operator } from '../../engine/expression-parser/ast'
import { evaluate } from '../../engine/expression-parser/evaluate'
import { parseFormula } from '../../engine/expression-parser/parse'
import { compare } from '../../engine/truth-map/truth-map'
import { type Material, OHMS_PER_CM } from '../../simulations/ohms-law/bench'

export interface Reading {
  voltage: number
  current: number
  length: number
  material: Material
}

export interface Series {
  length: number
  material: Material
  readings: Reading[]
}

export type Combination = Exclude<Operator, '^'>

/** Ideal meters have no noise, so a rule has to match very closely. */
const TOLERANCE = 0.001

const sameCoil = (a: Omit<Reading, 'voltage' | 'current'>, b: Omit<Reading, 'voltage' | 'current'>) =>
  a.length === b.length && a.material === b.material

/** Adds a reading in voltage order. Repeating the same conditions replaces the old reading. */
export function addReading(readings: readonly Reading[], reading: Reading): Reading[] {
  return [...readings.filter((old) => !sameCoil(old, reading) || old.voltage !== reading.voltage), reading].sort(
    (a, b) => a.voltage - b.voltage,
  )
}

/** One series per coil, shortest first. */
export function seriesByLength(readings: readonly Reading[]): Series[] {
  const series: Series[] = []
  for (const reading of readings) {
    const existing = series.find((s) => sameCoil(s, reading))
    if (existing) existing.readings.push(reading)
    else series.push({ length: reading.length, material: reading.material, readings: [reading] })
  }
  return series.sort((a, b) => a.length - b.length)
}

export function combine(operator: Combination, { voltage, current }: Reading): number {
  switch (operator) {
    case '+':
      return voltage + current
    case '-':
      return voltage - current
    case '*':
      return voltage * current
    case '/':
      return voltage / current
  }
}

export function isSteady(values: readonly number[]): boolean {
  return values.length > 0 && values.every((value) => compare(value, values[0]!, TOLERANCE).holds)
}

/** Runs a rule for V through the formula engine against every reading. Null means all of them match. */
export function firstMismatch(
  rule: string,
  readings: readonly Reading[],
): { reading: Reading; predicted: number | null } | null {
  const parsed = parseFormula(rule, ['I', 'R'])
  if (!parsed.ok) throw new Error(`The lesson built an invalid rule: ${parsed.error}`)
  for (const reading of readings) {
    const result = evaluate(parsed.node, { I: reading.current, R: reading.length * OHMS_PER_CM })
    if (!result.ok) return { reading, predicted: null }
    if (!compare(result.value, reading.voltage, TOLERANCE).holds) return { reading, predicted: result.value }
  }
  return null
}
