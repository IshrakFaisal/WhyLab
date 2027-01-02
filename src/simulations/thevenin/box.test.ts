import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf } from '../../engine/truth-map/subject'
import { BOX_A, fitTwo, HOT_BOX, LOAD, readHotNetwork, readNetwork, readStandIn, theveninOf } from './box'
import { THEVENIN_MAP } from './thevenin-map'

const loads = [null, ...Array.from({ length: LOAD.max }, (_, i) => i + 1)]

describe('the box with an 18 V battery, 6 Ω and 12 Ω', () => {
  it('acts like 12 V and 4 Ω, not 18 V and 18 Ω', () => {
    const { voltage, resistance } = theveninOf(BOX_A)
    expect(voltage).toBeCloseTo(12, 10)
    expect(resistance).toBeCloseTo(4, 10)
  })

  it.each([
    [2, 2, 4],
    [4, 1.5, 6],
    [8, 1, 8],
    [20, 0.5, 10],
  ])('gives a %d Ω load %d A and %d V, and so does its stand-in', (load, current, voltage) => {
    for (const reading of [readNetwork(BOX_A, load), readStandIn(theveninOf(BOX_A), load)]) {
      expect(reading.current).toBeCloseTo(current, 10)
      expect(reading.voltage).toBeCloseTo(voltage, 10)
    }
  })

  it('reads 12 V and no current with nothing connected', () => {
    expect(readNetwork(BOX_A, null)).toMatchObject({ current: 0 })
    expect(readNetwork(BOX_A, null).voltage).toBeCloseTo(12, 10)
  })

  it('still uses 18 W with nothing connected, while its stand-in uses none', () => {
    expect(readNetwork(BOX_A, null).watts).toBeCloseTo(18, 10)
    expect(readStandIn(theveninOf(BOX_A), null).watts).toBe(0)
  })
})

it('matches the exact formulas for every box a job can use', () => {
  for (const cells of [3, 7, 12]) {
    for (const series of [1, 5, 12]) {
      for (const shunt of [1, 6, 12]) {
        const box = { cells, series, shunt }
        const standIn = theveninOf(box)
        expect(standIn.voltage).toBeCloseTo((cells * 1.5 * shunt) / (series + shunt), 9)
        expect(standIn.resistance).toBeCloseTo((series * shunt) / (series + shunt), 9)
        for (const load of loads) expect(readNetwork(box, load).voltage).toBeCloseTo(readStandIn(standIn, load).voltage, 9)
      }
    }
  }
})

describe('a box with a tungsten coil', () => {
  it('obeys both circuit laws and the heating model', () => {
    for (const load of loads) {
      const { voltage, current, source } = readHotNetwork(BOX_A, load)
      expect(source).toBeCloseTo(voltage / BOX_A.shunt + current, 8)
      expect(voltage + source * BOX_A.series * (1 + 0.05 * source ** 2 * BOX_A.series)).toBeCloseTo(18, 8)
    }
  })

  it('is missed by any stand-in, however it is fitted', () => {
    const missOf = (a: number | null, b: number | null) => {
      const standIn = fitTwo(readHotNetwork(HOT_BOX, a), readHotNetwork(HOT_BOX, b))
      return Math.max(...loads.map((load) => Math.abs(readStandIn(standIn, load).voltage - readHotNetwork(HOT_BOX, load).voltage)))
    }
    for (const a of loads) for (const b of loads) if (a !== b) expect(missOf(a, b)).toBeGreaterThan(0.3)
  })

  it('has one answer at every load, with less voltage as more current flows', () => {
    expect(readHotNetwork(HOT_BOX, null)).toEqual({ voltage: 12, current: 0, source: 0, watts: 0 })
    const readings = loads.slice(1).map((load) => readHotNetwork(HOT_BOX, load))
    for (let i = 1; i < readings.length; i += 1) {
      expect(readings[i]!.voltage).toBeGreaterThan(readings[i - 1]!.voltage)
      expect(readings[i]!.current).toBeLessThan(readings[i - 1]!.current)
    }
  })
})

it('two readings of an ordinary box are enough to build its stand-in', () => {
  const standIn = fitTwo(readNetwork(BOX_A, 3), readNetwork(BOX_A, 17))
  expect(standIn.voltage).toBeCloseTo(12, 9)
  expect(standIn.resistance).toBeCloseTo(4, 9)
})

describe('the Truth Map of the box', () => {
  const mapFor = (source: string, altered = false) => {
    const parsed = parseFormula(source, THEVENIN_MAP.variables)
    if (!parsed.ok) throw new Error(parsed.error)
    return mapOf(THEVENIN_MAP, parsed.node, altered)
  }
  const law = 'Vth-I*R1*R2/(R1+R2)'

  it('"the load makes no difference" holds only where the load is at least 20 times the hidden resistance', () => {
    const { holds, total, cells } = mapFor('Vth')
    expect(total).toBe(14_400)
    const centre = (i: number, count: number, max: number) => 1 + ((i + 0.5) * (max - 1)) / count
    const expected = [...cells].filter((_, i) => {
      const [load, R2] = [centre(i % 160, 160, 60), centre(Math.floor(i / 160), 90, 12)]
      return (6 * R2) / (6 + R2) / load <= 0.05
    })
    expect(holds).toBe(expected.length)
    expect(holds / total).toBeGreaterThan(0.05)
    expect(holds / total).toBeLessThan(0.5)
  })

  it('adding the hidden resistances up is wrong almost everywhere', () => {
    expect(mapFor('Vth-I*(R1+R2)').holds / 14_400).toBeLessThan(0.1)
  })

  it('the law holds everywhere, until a coil inside heats up', () => {
    expect(mapFor(law).holds).toBe(14_400)
    const hot = mapFor(law, true).holds
    expect(hot).toBeLessThan(14_400)
    expect(hot).toBeGreaterThan(0)
  })
})
