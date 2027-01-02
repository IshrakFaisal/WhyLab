import { heatedCurrent, idealVoltage } from './model'

/** Ideal cells: their voltage does not sag when current flows. */
export const CELL_VOLTAGE = 1.5
export const MAX_CELLS = 8

/** Usable coil between the fixed end and the sliding contact, in cm. */
export const COIL_LENGTH = { min: 3, max: 20, step: 0.5 }

/** Resistance of each centimetre of coil when cold. */
export const OHMS_PER_CM = 1

/**
 * Simplified rise in a tungsten coil's resistance per watt. Chosen to make the bend easy to see;
 * real filaments also depend on cooling and time.
 */
export const TUNGSTEN_PER_WATT = 0.05

/** Nichrome's resistance barely changes with temperature, so the bench treats it as constant. */
export type Material = 'nichrome' | 'tungsten'

export interface BenchSettings {
  cells: number
  length: number
  closed: boolean
  material: Material
}

export interface BenchReading {
  /** Across the coil, in volts. */
  voltage: number
  /** In amperes. */
  current: number
  /** In ohms, at the coil's present temperature. */
  resistance: number
  voltsPerCm: number
  watts: number
}

/** What ideal meters show. The lesson, graphs and animation all use these numbers. */
export function readBench({ cells, length, closed, material }: BenchSettings): BenchReading {
  const cold = length * OHMS_PER_CM
  const voltage = closed ? cells * CELL_VOLTAGE : 0
  if (voltage === 0) return { voltage: 0, current: 0, resistance: cold, voltsPerCm: 0, watts: 0 }

  const current = material === 'tungsten' ? heatedCurrent(voltage, cold, TUNGSTEN_PER_WATT) : voltage / cold
  const resistance = material === 'tungsten' ? voltage / current : cold
  return { voltage, current, resistance, voltsPerCm: voltage / length, watts: idealVoltage(current, resistance) * current }
}
