import type { FormulaNode } from '../../engine/expression-parser/ast'
import { evaluate, type EvaluationResult } from '../../engine/expression-parser/evaluate'
import { nextGuess } from '../../engine/numerical-methods/newton'
import { curveOf, type CurveSpec, newtonEngine, NEWTONS, ROOT_TWO, type Start } from './curves'

/** What a student can read off the bench: the guess, the curve's height there, and its slope. */
export const LINE_VARIABLES = ['x', 'f', 's'] as const

/** One tangent line: where it touches, and where it lands. */
export interface Line {
  x: number
  height: number
  slope: number
  next: number
}

export function lineAt({ spec, start: x }: Start): Line {
  const curve = curveOf(spec)
  return { x, height: curve.f(x), slope: curve.slope(x), next: nextGuess(curve, x) }
}

export const claimAt = (formula: FormulaNode, { x, height, slope }: Line): EvaluationResult => evaluate(formula, { x, f: height, s: slope })

/** Only forgives rounding inside the computer. */
export const agrees = (claim: EvaluationResult, next: number) => claim.ok && Math.abs(claim.value - next) <= 1e-8 * Math.max(1, Math.abs(next))

const on = (spec: CurveSpec, starts: readonly number[]): Start[] => starts.map((start) => ({ spec, start }))

/** Every formula is tried on these. The lesson's own curve comes first, so a formula that only knows √2 gets some way before it fails. */
export const testLines = (): Start[] => [
  ...on(ROOT_TWO, [1, 2, 3, 1.5, 0.5, -1, -2]),
  ...on({ kind: 'square', c: 3 }, [1, 2, 3]),
  ...on(NEWTONS, [2, 3, 1]),
  // Nearly level lines land far outside anything a student could check by eye.
  ...Array.from({ length: 200 }, (_, seed) => newtonEngine.generate(seed + 1)).filter((start) => Math.abs(lineAt(start).slope) > 0.05),
]

export interface LineFailure {
  at: Start
  line: Line
  claim: EvaluationResult
  /** How many lines the formula got right first. */
  passed: number
}

/** The first line a formula gets wrong, or null if it gets every test line right. */
export function findMiss(formula: FormulaNode): LineFailure | null {
  for (const [passed, at] of testLines().entries()) {
    const line = lineAt(at)
    const claim = claimAt(formula, line)
    if (!agrees(claim, line.next)) return { at, line, claim, passed }
  }
  return null
}
