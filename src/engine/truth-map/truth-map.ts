import type { EvaluationProblem, EvaluationResult } from '../expression-parser/evaluate'

export interface Axis {
  min: number
  max: number
  count: number
}

export const FAILS = 0
export const HOLDS = 1
export const UNDEFINED = 2

export interface Comparison {
  holds: boolean
  /** Claim minus model. */
  difference: number
  /** Size of the difference as a fraction of the model's value. */
  relativeError: number
}

export interface TruthMapInput {
  x: Axis
  y: Axis
  /** Largest relative error that still counts as holding, for example 0.05. */
  tolerance: number
  claim: (x: number, y: number) => EvaluationResult
  model: (x: number, y: number) => number
}

export interface TruthMap {
  /** One of FAILS, HOLDS or UNDEFINED per point, at index row * x.count + column. Row 0 is the lowest y. */
  cells: Uint8Array
  total: number
  holds: number
  fails: number
  undefinedCount: number
  /** Why the first undefined point could not be calculated. */
  problem: EvaluationProblem | null
}

export function cellCentre(axis: Axis, index: number): number {
  return axis.min + ((index + 0.5) * (axis.max - axis.min)) / axis.count
}

export function compare(predicted: number, actual: number, tolerance: number): Comparison {
  const difference = predicted - actual
  const size = Math.abs(difference)
  return {
    holds: size <= tolerance * Math.abs(actual),
    difference,
    relativeError: size === 0 ? 0 : size / Math.abs(actual),
  }
}

/** Tests the claim against the model at the centre of every grid cell. */
export function computeTruthMap({ x, y, tolerance, claim, model }: TruthMapInput): TruthMap {
  const total = x.count * y.count
  const cells = new Uint8Array(total)
  let holds = 0
  let undefinedCount = 0
  let problem: EvaluationProblem | null = null

  for (let row = 0; row < y.count; row += 1) {
    const yValue = cellCentre(y, row)
    for (let column = 0; column < x.count; column += 1) {
      const xValue = cellCentre(x, column)
      const index = row * x.count + column
      const predicted = claim(xValue, yValue)
      if (!predicted.ok) {
        cells[index] = UNDEFINED
        undefinedCount += 1
        problem ??= predicted.problem
      } else if (compare(predicted.value, model(xValue, yValue), tolerance).holds) {
        cells[index] = HOLDS
        holds += 1
      }
    }
  }

  return { cells, total, holds, fails: total - holds - undefinedCount, undefinedCount, problem }
}
