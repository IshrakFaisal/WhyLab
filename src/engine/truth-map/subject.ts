import { evaluate, type EvaluationResult } from '../expression-parser/evaluate'
import type { FormulaNode } from '../expression-parser/ast'
import { type Axis, computeTruthMap } from './truth-map'

export interface SubjectAxis extends Axis {
  name: string
  unit: string
  unitName: string
  ticks: readonly number[]
  /** Slider position when the page opens. */
  start: number
  /** Slider step. 0.1 if left out. */
  step?: number
}

/** Everything the Truth Map page needs to test claims about one quantity. */
export interface MapSubject {
  /** Heads the page. "Where is your formula true?" if left out. */
  title?: string
  intro: string
  /** The quantity students write a formula for. */
  target: { symbol: string; name: string; unit: string }
  variables: readonly string[]
  /** Explains the variables under the formula box. */
  hint: string
  example: string
  x: SubjectAxis
  y: SubjectAxis
  tolerance: number
  /** Values of the variables at a point. */
  values: (x: number, y: number, altered: boolean) => Record<string, number>
  /** The true value of the target at a point. */
  model?: (x: number, y: number, altered: boolean) => number
  /** For claims that something never changes: the same variables after the event. The formula is then compared with itself. */
  after?: (x: number, y: number, altered: boolean) => Record<string, number>
  /** Names a point in words. Made from the axis units if left out. */
  describe?: (x: number, y: number) => string
  /** Something to say about a formula whatever its map looks like. */
  remark?: (formula: FormulaNode) => string | null
  /** An assumption students can switch off. */
  alteration?: { label: string; note: string }
}

/** What the formula claims at a point, and the figure it has to match. */
export function testAt(subject: MapSubject, formula: FormulaNode, x: number, y: number, altered: boolean): { claim: EvaluationResult; actual: number } {
  const given = evaluate(formula, subject.values(x, y, altered))
  if (!subject.after) return { claim: given, actual: subject.model?.(x, y, altered) ?? NaN }
  return given.ok ? { claim: evaluate(formula, subject.after(x, y, altered)), actual: given.value } : { claim: given, actual: NaN }
}

/** Tests a formula at every point of the subject's grid. */
export const mapOf = (subject: MapSubject, formula: FormulaNode, altered = false) =>
  computeTruthMap({
    x: subject.x,
    y: subject.y,
    tolerance: subject.tolerance,
    claim: (x, y) => testAt(subject, formula, x, y, altered).claim,
    model: (x, y) => testAt(subject, formula, x, y, altered).actual,
  })
