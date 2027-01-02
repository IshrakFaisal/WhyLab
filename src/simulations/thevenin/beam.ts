import { CELL_VOLTAGE } from '../ohms-law/bench'
import { BOX_A } from './box'

/** A light beam marked 0 to 18. What hangs from it, and the single weight trying to match it. */
export type Beam = {
  /** Extra weight hung at mark 0 on both beams. */
  load: number
  /** The single weight: where it hangs and how heavy it is. */
  mark: number
  weight: number
}

/** A weight of 24 stands for 1 Ω, so weights that match the lesson's coils are whole numbers. */
export const weightOf = (ohms: number) => 24 / ohms
export const ohmsOf = (weight: number) => 24 / weight

/** Box A as weights: the battery's coil hangs at the battery's voltage, and the other coil at 0 V. */
export const BOX_WEIGHTS = [
  { mark: BOX_A.cells * CELL_VOLTAGE, weight: weightOf(BOX_A.series) },
  { mark: 0, weight: weightOf(BOX_A.shunt) },
] as const

/** Where a beam balances: the average of the marks, counted by weight. */
export function balanceOf(weights: readonly { mark: number; weight: number }[]): number {
  const total = weights.reduce((sum, { weight }) => sum + weight, 0)
  return weights.reduce((sum, { mark, weight }) => sum + mark * weight, 0) / total
}

export const boxBalance = (load: number) => balanceOf([...BOX_WEIGHTS, { mark: 0, weight: load }])
export const singleBalance = ({ load, mark, weight }: Beam) => balanceOf([{ mark, weight }, { mark: 0, weight: load }])
export const matches = (beam: Beam) => Math.abs(boxBalance(beam.load) - singleBalance(beam)) < 1e-9
