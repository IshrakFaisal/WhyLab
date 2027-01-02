import { CELL_VOLTAGE, MAX_CELLS, OHMS_PER_CM } from '../ohms-law/bench'

export interface JunctionSettings {
  cells: number
  /** Coil in use on each branch, in cm. Each centimetre is 1 Ω. */
  first: number
  second: number
  /** Main switch. */
  closed: boolean
  /** Whether branch 2 is connected. */
  joined: boolean
}

export interface JunctionReading {
  /** Across both branches, in volts. */
  voltage: number
  /** In amperes, before the fork. */
  main: number
  first: number
  second: number
  /** After the branches meet again. */
  returning: number
}

/** Two nichrome coils side by side on an ideal battery, read by ideal meters. */
export function readJunction({ cells, first, second, closed, joined }: JunctionSettings): JunctionReading {
  const voltage = closed ? cells * CELL_VOLTAGE : 0
  if (voltage === 0) return { voltage: 0, main: 0, first: 0, second: 0, returning: 0 }
  const [a, b] = [first * OHMS_PER_CM, second * OHMS_PER_CM]
  const combined = joined ? (a * b) / (a + b) : a
  const main = voltage / combined
  return { voltage, main, first: voltage / a, second: joined ? voltage / b : 0, returning: main }
}

const sum = (currents: readonly number[]) => currents.reduce((total, current) => total + current, 0)

/** Current arriving at a junction minus current leaving it. In a steady circuit this is zero. */
export const netCurrent = (arriving: readonly number[], leaving: readonly number[]) => sum(arriving) - sum(leaving)

/** The circuit with a capacitor at its junction. Values chosen so charging takes a few seconds. */
export const CHARGING = { supply: MAX_CELLS * CELL_VOLTAGE, before: 4, after: 12, farads: 0.5 }
/** Seconds shown, by which time the currents have all but settled. */
export const CHARGING_TIME = 8

/**
 * Exact solution for a capacitor that starts empty:
 * battery → 4 Ω → junction (with 0.5 F attached) → 12 Ω → battery.
 */
export function chargingAt(seconds: number): { arriving: number; leaving: number; storing: number; charge: number } {
  const { supply, before, after, farads } = CHARGING
  const settled = (supply * after) / (before + after)
  const timeConstant = (farads * before * after) / (before + after)
  const voltage = settled * (1 - Math.exp(-seconds / timeConstant))
  const arriving = (supply - voltage) / before
  const leaving = voltage / after
  return { arriving, leaving, storing: (settled / timeConstant) * farads * Math.exp(-seconds / timeConstant), charge: farads * voltage }
}
