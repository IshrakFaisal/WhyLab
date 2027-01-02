import { BOX_A, readNetwork, readStandIn } from '../../simulations/thevenin/box'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'

export interface BoxSettings {
  /** Load in use on every box, in ohms. */
  load: number
  /** The load is connected. */
  closed: boolean
}

/** The box a student builds: a battery and a coil. */
export interface Build {
  cells: number
  coil: number
}

/** What both boxes showed. `load` is null with nothing connected. */
export interface Reading {
  load: number | null
  voltage: number
  current: number
}

export const connected = ({ load, closed }: BoxSettings) => (closed ? load : null)
export const standInOf = ({ cells, coil }: Build) => ({ voltage: cells * CELL_VOLTAGE, resistance: coil })

export function takeReading(load: number | null): Reading {
  const { voltage, current } = readNetwork(BOX_A, load)
  return { load, voltage, current }
}

export const hasReading = (readings: readonly Reading[], load: number | null) => readings.some((r) => r.load === load)

/** Kept in order from nothing connected, then from the lightest load to the heaviest. */
export const addReading = (readings: readonly Reading[], reading: Reading): Reading[] =>
  hasReading(readings, reading.load) ? [...readings] : [...readings, reading].sort((a, b) => a.current - b.current)

/** What the student's box gives under the same load as a reading. */
export const builtVoltage = (build: Build, { load }: Pick<Reading, 'load'>) => readStandIn(standInOf(build), load).voltage

export const misses = (build: Build, readings: readonly Reading[]) =>
  readings.filter((reading) => Math.abs(builtVoltage(build, reading) - reading.voltage) > 1e-6)

export const formatVolts = (volts: number) => volts.toFixed(2)
export const loadName = (load: number | null) => (load === null ? 'nothing connected' : `a ${load} Ω load`)
