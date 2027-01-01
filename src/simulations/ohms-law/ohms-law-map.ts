import type { FormulaNode } from '../../engine/expression-parser/ast'
import { evaluate } from '../../engine/expression-parser/evaluate'
import { type Axis, computeTruthMap, type TruthMap } from '../../engine/truth-map/truth-map'
import { CURRENT, modelVoltage, RESISTANCE } from './model'

export const TOLERANCE = 0.05
export const RESISTANCE_AXIS: Axis = { ...RESISTANCE, count: 160 }
export const CURRENT_AXIS: Axis = { ...CURRENT, count: 70 }

/** Resistance runs along x, current along y. */
export function ohmsLawTruthMap(formula: FormulaNode, heating: boolean): TruthMap {
  return computeTruthMap({
    x: RESISTANCE_AXIS,
    y: CURRENT_AXIS,
    tolerance: TOLERANCE,
    claim: (R, I) => evaluate(formula, { I, R }),
    model: (R, I) => modelVoltage(I, R, heating),
  })
}
