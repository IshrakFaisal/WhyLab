import { type JunctionSettings, readJunction } from '../../simulations/kcl/junction'

export interface Reading {
  /** Resistance of each branch, in ohms. */
  firstOhms: number
  secondOhms: number
  main: number
  first: number
  second: number
  returning: number
}

/** How a current counts in the total: 1 adds, -1 subtracts, 0 leaves it out. */
export type Sign = 1 | -1 | 0
export type Wire = 'main' | 'first' | 'second'
export type Signs = Record<Wire, Sign>

export function takeReading(settings: JunctionSettings): Reading {
  const { main, first, second, returning } = readJunction(settings)
  return { firstOhms: settings.first, secondOhms: settings.second, main, first, second, returning }
}

const sameCoils = (a: Reading, b: Reading) => a.firstOhms === b.firstOhms && a.secondOhms === b.secondOhms

export const hasReading = (readings: readonly Reading[], reading: Reading) => readings.some((r) => sameCoils(r, reading))

export const addReading = (readings: readonly Reading[], reading: Reading): Reading[] =>
  hasReading(readings, reading) ? [...readings] : [...readings, reading]

export const totalOf = (signs: Signs, { main, first, second }: Reading) =>
  signs.main * main + signs.first * first + signs.second * second

/** Far below the last digit on the meters, but above rounding in the arithmetic. */
const NOTHING = 1e-9

/** The first reading whose total is not zero. Null means every reading balances. */
export const firstImbalance = (signs: Signs, readings: readonly Reading[]): Reading | null =>
  readings.find((reading) => Math.abs(totalOf(signs, reading)) > NOTHING) ?? null
