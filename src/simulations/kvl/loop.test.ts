import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf } from '../../engine/truth-map/subject'
import { KVL_MAP } from './kvl-map'
import { inducedLoop, levelsOf, netVoltage, readLoop } from './loop'

const settings = { cells: 8, coils: [1, 2, 3] as const, closed: true }

describe('netVoltage', () => {
  it('is zero for a 12 V source with drops of 2 V, 4 V and 6 V', () => {
    expect(netVoltage([12, -2, -4, -6])).toBe(0)
  })
})

describe('readLoop', () => {
  it('shares 12 V as 2 V, 4 V and 6 V across 1 Ω, 2 Ω and 3 Ω, not equally', () => {
    const { current, drops, gap } = readLoop(settings)
    expect(current).toBeCloseTo(2, 12)
    ;[2, 4, 6].forEach((volts, i) => expect(drops[i]).toBeCloseTo(volts, 12))
    expect(gap).toBe(0)
  })

  it('puts the whole battery voltage across an open switch', () => {
    expect(readLoop({ ...settings, closed: false })).toEqual({ supply: 12, current: 0, drops: [0, 0, 0], gap: 12 })
  })

  it('comes back to 0 V for every battery and set of coils, open or closed', () => {
    for (let cells = 0; cells <= 8; cells += 1)
      for (let a = 1; a <= 10; a += 3)
        for (let b = 1; b <= 10; b += 1)
          for (let c = 1; c <= 10; c += 1)
            for (const closed of [true, false]) {
              const { supply, drops, gap } = readLoop({ cells, coils: [a, b, c], closed })
              expect(Math.abs(netVoltage([supply, ...drops.map((d) => -d), -gap]))).toBeLessThan(1e-12)
            }
  })

  it('gives the level at each point of the loop', () => {
    const levels = levelsOf([12, -2, -4, -6, 0])
    expect(levels).toEqual([0, 12, 10, 6, 0, 0])
  })
})

describe('a loop around a changing magnetic field', () => {
  it('has drops that do not cancel, until the induced voltage is counted', () => {
    const { current, drops } = inducedLoop(4)
    expect(current).toBe(1)
    expect(drops).toEqual([1, 3])
    expect(netVoltage(drops.map((d) => -d))).toBe(-4)
    expect(netVoltage([4, ...drops.map((d) => -d)])).toBe(0)
  })
  it('does nothing while the field is steady', () => {
    expect(inducedLoop(0)).toEqual({ current: 0, drops: [0, 0] })
  })
})

describe('the Truth Map of the loop', () => {
  const mapFor = (source: string) => {
    const parsed = parseFormula(source, KVL_MAP.variables)
    if (!parsed.ok) throw new Error(parsed.error)
    return mapOf(KVL_MAP, parsed.node)
  }
  it('"the coils share equally" holds only in a narrow strip', () => {
    const { holds, total, cells } = mapFor('V/3')
    expect(total).toBe(14_400)
    // V/3 is right within 5% when R1 is between 0.95 and 1.05 of its share, a third of the total resistance.
    const centre = (i: number, count: number) => 1 + ((i + 0.5) * 9) / count
    const expected = [...cells].filter((_, i) => {
      const [R1, R2] = [centre(i % 160, 160), centre(Math.floor(i / 160), 90)]
      const truth = (12 * R1) / (R1 + R2 + 3)
      return Math.abs(4 - truth) <= 0.05 * truth
    })
    expect(holds).toBe(expected.length)
    expect(holds).toBeGreaterThan(0)
  })
  it.each(['V-V2-V3', 'V*R1/(R1+R2+3)'])('%s holds everywhere', (source) => {
    expect(mapFor(source).holds).toBe(14_400)
  })
})
