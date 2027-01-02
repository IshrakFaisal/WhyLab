import { CELL_VOLTAGE, OHMS_PER_CM } from '../ohms-law/bench'

/** Usable length of each coil in the loop, in cm. Each centimetre is 1 Ω. */
export const LOOP_COIL = { min: 1, max: 10, step: 1 }

export type Three<T> = readonly [T, T, T]

export interface LoopSettings {
  cells: number
  /** Coil in use, in cm, in the order the loop meets them from the battery's positive end. */
  coils: Three<number>
  closed: boolean
}

export interface LoopReading {
  /** Across the battery, in volts. */
  supply: number
  /** The same everywhere in the loop, in amperes. */
  current: number
  /** Across each coil, in volts. */
  drops: Three<number>
  /** Across the switch, in volts. */
  gap: number
}

/** Three nichrome coils in a chain on an ideal battery, read by ideal meters. */
export function readLoop({ cells, coils, closed }: LoopSettings): LoopReading {
  const supply = cells * CELL_VOLTAGE
  // An open switch stops the current, so no coil drops any voltage.
  if (!closed || supply === 0) return { supply, current: 0, drops: [0, 0, 0], gap: supply }
  const [a, b, c] = coils
  const current = supply / ((a + b + c) * OHMS_PER_CM)
  const drop = (cm: number) => current * cm * OHMS_PER_CM
  return { supply, current, drops: [drop(a), drop(b), drop(c)], gap: 0 }
}

/** Adds the voltage changes met on a walk. Around a closed loop with no changing magnetic field, this is zero. */
export const netVoltage = (changes: readonly number[]) => changes.reduce((total, change) => total + change, 0)

/** The level before the first change and after each one. */
export function levelsOf(changes: readonly number[]): number[] {
  const levels = [0]
  for (const change of changes) levels.push(levels.at(-1)! + change)
  return levels
}

/** Two coils joined in a ring around a magnet, with no battery. */
export const RING = { first: 1, second: 3 }

/**
 * Faraday's law: flux changing at 1 Wb/s drives 1 V around a single loop. Each meter stays on its own
 * side of the magnet, so it reads the current times its own coil's resistance.
 */
export function inducedLoop(fluxRate: number): { current: number; drops: readonly [number, number] } {
  const current = fluxRate / (RING.first + RING.second)
  return { current, drops: [current * RING.first, current * RING.second] }
}
