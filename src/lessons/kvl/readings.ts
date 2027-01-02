import { type LoopSettings, netVoltage, readLoop, type Three } from '../../simulations/kvl/loop'

export interface Reading {
  coils: Three<number>
  supply: number
  drops: Three<number>
}

/** How each part changes the level on a walk round the loop: 1 is a rise, -1 a drop, 0 not decided. */
export type Sign = 1 | -1 | 0
/** Battery, then the three coils. */
export type Signs = readonly [Sign, Sign, Sign, Sign]

export function takeReading(settings: LoopSettings): Reading {
  const { supply, drops } = readLoop(settings)
  return { coils: settings.coils, supply, drops }
}

const isSame = (a: Reading, b: Reading) => a.supply === b.supply && a.coils.every((cm, i) => cm === b.coils[i])

export const hasReading = (readings: readonly Reading[], reading: Reading) => readings.some((r) => isSame(r, reading))

export const addReading = (readings: readonly Reading[], reading: Reading): Reading[] =>
  hasReading(readings, reading) ? [...readings] : [...readings, reading]

/** The changes in level a student's signs describe. */
export const changesOf = (signs: Signs, { supply, drops }: Pick<Reading, 'supply' | 'drops'>) =>
  [supply, ...drops].map((volts, i) => signs[i]! * volts)

export const totalOf = (signs: Signs, reading: Reading) => netVoltage(changesOf(signs, reading))

/** The first reading where the walk does not end at its starting level. */
export const firstImbalance = (signs: Signs, readings: readonly Reading[]): Reading | null =>
  readings.find((reading) => Math.abs(totalOf(signs, reading)) > 1e-9) ?? null

export const formatVolts = (volts: number) => volts.toFixed(2)
/** With a true minus sign, and no "−0.00". */
export const formatChange = (volts: number) =>
  Math.abs(volts) < 0.005 ? '0' : `${volts > 0 ? '+' : '−'}${formatVolts(Math.abs(volts))}`
