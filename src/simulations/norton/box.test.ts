import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf } from '../../engine/truth-map/subject'
import { BOX_A, readHotNetwork, readNetwork, readStandIn, theveninOf } from '../thevenin/box'
import { LOAD_FROM_WIRE, nortonOf, PANEL, panelCurrent, readPanel, readSteady } from './box'
import { NORTON_MAP } from './norton-map'

const loads = [null, ...Array.from({ length: LOAD_FROM_WIRE.max + 1 }, (_, i) => i)]

describe('the box with an 18 V battery, 6 Ω and 12 Ω', () => {
  it('gives plain wire 3 A, not the 1 A that flows with nothing connected', () => {
    expect(readNetwork(BOX_A, null).source).toBeCloseTo(1, 10)
    expect(readNetwork(BOX_A, 0).current).toBeCloseTo(3, 10)
    expect(readNetwork(BOX_A, 0).voltage).toBeCloseTo(0, 10)
  })

  it('acts like 3 A with 4 Ω across it', () => {
    const { amps, coil } = nortonOf(BOX_A)
    expect(amps).toBeCloseTo(3, 10)
    expect(coil).toBeCloseTo(4, 10)
  })

  it.each([
    [2, 2, 4],
    [4, 1.5, 6],
    [8, 1, 8],
    [20, 0.5, 10],
  ])('gives a %d Ω load %d A and %d V, and so do both stand-ins', (load, current, voltage) => {
    for (const reading of [readNetwork(BOX_A, load), readStandIn(theveninOf(BOX_A), load), readSteady(nortonOf(BOX_A), load)]) {
      expect(reading.current).toBeCloseTo(current, 10)
      expect(reading.voltage).toBeCloseTo(voltage, 10)
    }
  })

  it('wastes different heat inside each of the three boxes', () => {
    const heat = (load: number | null) => [readNetwork(BOX_A, load), readStandIn(theveninOf(BOX_A), load), readSteady(nortonOf(BOX_A), load)].map(({ watts }) => watts)
    for (const [load, expected] of [[null, [18, 0, 36]], [0, [54, 36, 0]]] as const) heat(load).forEach((watts, i) => expect(watts).toBeCloseTo(expected[i]!, 9))
  })
})

it('matches the exact formulas, and the battery stand-in, for other boxes', () => {
  for (const cells of [3, 7, 12]) {
    for (const series of [1, 5, 12]) {
      for (const shunt of [1, 6, 12]) {
        const box = { cells, series, shunt }
        const steady = nortonOf(box)
        expect(steady.amps).toBeCloseTo((cells * 1.5) / series, 9)
        expect(steady.amps * steady.coil).toBeCloseTo(theveninOf(box).voltage, 9)
        for (const load of loads) {
          expect(readSteady(steady, load).voltage).toBeCloseTo(readNetwork(box, load).voltage, 9)
          expect(readSteady(steady, load).current).toBeCloseTo(readNetwork(box, load).current, 9)
        }
      }
    }
  }
})

it('reads plain wire across a tungsten box too', () => {
  const { voltage, current, source } = readHotNetwork(BOX_A, 0)
  expect(voltage).toBe(0)
  expect(current).toBe(source)
  expect(current).toBeLessThan(3)
  // A hair of resistance gives almost the same current, so the two cases join up.
  expect(readHotNetwork(BOX_A, 1e-6).current).toBeCloseTo(current, 5)
})

describe('the solar panel', () => {
  it('shares the box’s two end readings, yet gives a 4 Ω load 10.1 V instead of 6 V', () => {
    expect(readPanel(0)).toMatchObject({ voltage: 0, current: 3 })
    expect(readPanel(null)).toMatchObject({ voltage: 12, current: 0 })
    expect(panelCurrent(0)).toBe(3)
    expect(panelCurrent(PANEL.open)).toBeCloseTo(0, 12)
    expect(readPanel(4).voltage).toBeCloseTo(10.14, 2)
    expect(readPanel(4).current).toBeCloseTo(2.534, 3)
    expect(readSteady({ amps: 3, coil: 4 }, 4).voltage).toBeCloseTo(6, 10)
  })
  it('obeys its own curve at every load', () => {
    for (const load of loads.slice(2) as number[]) {
      const { voltage, current } = readPanel(load)
      expect(current).toBeCloseTo(panelCurrent(voltage), 9)
      expect(voltage).toBeCloseTo(current * load, 9)
    }
  })
  it('is missed by every steady source with one coil', () => {
    for (let amps = 0; amps <= 6; amps += 0.05) {
      for (let coil = 1; coil <= 200; coil *= 1.1) {
        const worst = Math.max(...loads.map((load) => Math.abs(readSteady({ amps, coil }, load).current - readPanel(load).current)))
        expect(worst).toBeGreaterThan(0.1)
      }
    }
  })
})

describe('the Truth Map of the box', () => {
  const mapFor = (source: string, altered = false) => {
    const parsed = parseFormula(source, NORTON_MAP.variables)
    if (!parsed.ok) throw new Error(parsed.error)
    return mapOf(NORTON_MAP, parsed.node, altered)
  }
  const law = 'IN-V*(R1+R2)/(R1*R2)'

  it('"the same current through any load" holds only where the load is at most 5% of the hidden resistance', () => {
    const { holds, total, cells } = mapFor('IN')
    expect(total).toBe(14_400)
    const centre = (i: number, count: number, min: number, max: number) => min + ((i + 0.5) * (max - min)) / count
    const expected = [...cells].filter((_, i) => {
      const [load, R2] = [centre(i % 160, 160, 0.02, 1), centre(Math.floor(i / 160), 90, 1, 12)]
      return load / ((6 * R2) / (6 + R2)) <= 0.05
    })
    expect(holds).toBe(expected.length)
    expect(holds / total).toBeCloseTo(0.128, 3)
  })

  it('the law holds everywhere, until a coil inside heats up', () => {
    expect(mapFor(law).holds).toBe(14_400)
    const hot = mapFor(law, true).holds
    expect(hot).toBeLessThan(14_400)
    expect(hot).toBeGreaterThan(1_000)
  })

  it('using the 1 A that flows with nothing connected fails almost everywhere', () => {
    expect(mapFor('18/(R1+R2)').holds / 14_400).toBeLessThan(0.05)
  })
})
