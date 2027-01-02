import { CELL_VOLTAGE } from '../ohms-law/bench'
import { readLoop } from './loop'

/** Three coils in a chain, each in its own cup of water. Each centimetre of coil is 1 Ω. */
export type Cups = { cells: number; one: number; two: number; three: number }

/** How long the heaters run, in seconds. */
export const RUN = 60
/** Water in each cup, in grams, and the energy that warms a gram by 1 °C, in joules. */
export const CUP = { grams: 50, joulesPerGram: 4.18 }

export interface Heat {
  /** Energy the battery gives in one run, in joules. */
  given: number
  /** Heat each cup gets, in joules. */
  cups: readonly [number, number, number]
  /** Charge that goes round, in coulombs. */
  charge: number
}

export function heatOf({ cells, one, two, three }: Cups): Heat {
  const { current } = readLoop({ cells, coils: [one, two, three], closed: true })
  // Found from each coil's own heating, so the total is a check and not an assumption.
  const heat = (ohms: number) => current ** 2 * ohms * RUN
  return { given: cells * CELL_VOLTAGE * current * RUN, cups: [heat(one), heat(two), heat(three)], charge: current * RUN }
}

export const warmingOf = (joules: number) => joules / (CUP.grams * CUP.joulesPerGram)
