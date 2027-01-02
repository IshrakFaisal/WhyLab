import type { FormulaNode } from '../../engine/expression-parser/ast'
import { evaluate, type EvaluationResult } from '../../engine/expression-parser/evaluate'
import { type Crash, momentumOf, type Velocities } from '../../engine/mechanics/collision'
import { speedsAfter, testCrashes } from './crashes'

/** A student's formula for a total. The claim is that a crash leaves it unchanged. */
export const TOTAL_VARIABLES = ['m1', 'v1', 'm2', 'v2'] as const

export const valuesOf = ({ m1, m2 }: Pick<Crash, 'm1' | 'm2'>, { v1, v2 }: Velocities) => ({ m1, v1, m2, v2 })

export interface Totals {
  before: EvaluationResult
  after: EvaluationResult
  kept: boolean
}

/** Only forgives rounding inside the computer. */
const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

export function totalsOf(formula: FormulaNode, crash: Crash, friction = 0): Totals {
  const before = evaluate(formula, valuesOf(crash, crash))
  const after = evaluate(formula, valuesOf(crash, speedsAfter(crash, friction)))
  return { before, after, kept: before.ok && after.ok && same(before.value, after.value) }
}

/** True if the total never depends on the speeds, such as m1 + m2. No crash could change it, so it says nothing. */
export function ignoresSpeed(formula: FormulaNode): boolean {
  const speeds = [
    { v1: 1, v2: 0 },
    { v1: 2.3, v2: -0.7 },
    { v1: -1.1, v2: 3.1 },
  ]
  return [
    { m1: 1, m2: 1 },
    { m1: 2, m2: 3.5 },
  ].every((masses) => {
    const totals = speeds.map((v) => evaluate(formula, valuesOf(masses, v)))
    const [first] = totals
    return first!.ok && totals.every((t) => t.ok && same(t.value, first!.ok ? first!.value : NaN))
  })
}

export interface TotalFailure {
  crash: Crash
  totals: Totals
  /** How many crashes the formula got right first. */
  passed: number
}

/** The first crash that changes the total, or null if none of the test crashes does. */
export function findChange(formula: FormulaNode): TotalFailure | null {
  for (const [passed, crash] of testCrashes().entries()) {
    const totals = totalsOf(formula, crash)
    if (!totals.kept) return { crash, totals, passed }
  }
  return null
}

/** Whether a formula is the plain sum of mass times velocity, and not something built from it. */
export const isPlainMomentum = (formula: FormulaNode) =>
  testCrashes().every((crash) => {
    const { before } = totalsOf(formula, crash)
    return before.ok && same(before.value, momentumOf(crash, crash))
  })
