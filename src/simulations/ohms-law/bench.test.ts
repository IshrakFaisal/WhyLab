import { describe, expect, it } from 'vitest'
import { type BenchSettings, readBench } from './bench'
import { heatedCurrent, heatedVoltage } from './model'

const settings = (changes: Partial<BenchSettings>): BenchSettings => ({
  cells: 4,
  length: 10,
  closed: true,
  material: 'nichrome',
  ...changes,
})

describe('readBench', () => {
  it('9 V across 4.5 Ω gives 2 A', () => {
    expect(readBench(settings({ cells: 6, length: 4.5 }))).toMatchObject({ voltage: 9, resistance: 4.5, current: 2 })
  })

  it('the opening mystery: 3 cm carries 4 A, 20 cm carries 0.6 A', () => {
    expect(readBench(settings({ cells: 8, length: 3 })).current).toBeCloseTo(4, 12)
    expect(readBench(settings({ cells: 8, length: 20 })).current).toBeCloseTo(0.6, 12)
  })

  it('doubling the cells doubles the current; doubling the coil halves it', () => {
    const start = readBench(settings({})).current
    expect(readBench(settings({ cells: 8 })).current).toBeCloseTo(2 * start, 12)
    expect(readBench(settings({ length: 20 })).current).toBeCloseTo(start / 2, 12)
  })

  it('spreads the voltage over the coil', () => {
    expect(readBench(settings({ cells: 8, length: 10 })).voltsPerCm).toBeCloseTo(1.2, 12)
  })

  it('reads zero across the coil with the switch open or no cells', () => {
    for (const reading of [readBench(settings({ closed: false })), readBench(settings({ cells: 0 }))]) {
      expect(reading).toMatchObject({ voltage: 0, current: 0, voltsPerCm: 0 })
    }
  })
})

describe('tungsten', () => {
  it('passes less current than nichrome, and more so at higher voltage', () => {
    const ratio = (cells: number) =>
      readBench(settings({ cells, length: 3, material: 'tungsten' })).current / readBench(settings({ cells, length: 3 })).current
    expect(ratio(1)).toBeLessThan(1)
    expect(ratio(8)).toBeLessThan(ratio(4))
    expect(ratio(8)).toBeLessThan(0.7)
  })

  it('reports the hot resistance, so V = I × R still describes that single moment', () => {
    const hot = readBench(settings({ cells: 8, length: 3, material: 'tungsten' }))
    expect(hot.resistance).toBeGreaterThan(3)
    expect(hot.current * hot.resistance).toBeCloseTo(hot.voltage, 9)
  })
})

describe('heatedCurrent', () => {
  it.each([
    [12, 3, 0.05],
    [1.5, 20, 0.05],
    [12, 10, 0.002],
  ])('inverts heatedVoltage for %d V, %d Ω, k = %d', (voltage, resistance, perWatt) => {
    expect(heatedVoltage(heatedCurrent(voltage, resistance, perWatt), resistance, perWatt)).toBeCloseTo(voltage, 9)
  })
})
