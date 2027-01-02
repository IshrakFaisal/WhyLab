import { readSteady, type Steady } from '../../simulations/norton/box'
import { hasReading, type Reading } from '../thevenin/readings'

/** Kept in order from plain wire to nothing connected. */
export const addReading = (readings: readonly Reading[], reading: Reading): Reading[] =>
  hasReading(readings, reading.load) ? [...readings] : [...readings, reading].sort((a, b) => a.voltage - b.voltage)

/** What the student's box gives under the same load as a reading. */
export const builtCurrent = (steady: Steady, { load }: Pick<Reading, 'load'>) => readSteady(steady, load).current

/** Compares voltages too, because with nothing connected every box gives 0 A. */
export const misses = (steady: Steady, readings: readonly Reading[]) =>
  readings.filter(({ load, voltage, current }) => {
    const mine = readSteady(steady, load)
    return Math.abs(mine.current - current) > 1e-6 || Math.abs(mine.voltage - voltage) > 1e-6
  })

export const loadName = (load: number | null) => (load === null ? 'nothing connected' : load === 0 ? 'plain wire' : `a ${load} Ω load`)
