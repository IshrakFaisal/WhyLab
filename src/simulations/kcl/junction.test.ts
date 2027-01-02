import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf } from '../../engine/truth-map/subject'
import { chargingAt, CHARGING_TIME, netCurrent, readJunction } from './junction'
import { KCL_MAP } from './kcl-map'

const settings = { cells: 8, first: 10, second: 20, closed: true, joined: true }

describe('netCurrent', () => {
  it('is zero for 3 A + 2 A arriving and 4 A + 1 A leaving', () => {
    expect(netCurrent([3, 2], [4, 1])).toBe(0)
  })
  it('is what would pile up when the currents do not match', () => {
    expect(netCurrent([3, 2], [4])).toBe(1)
  })
})

describe('readJunction', () => {
  it('sends twice the current through 10 Ω as through 20 Ω', () => {
    const { main, first, second, returning } = readJunction(settings)
    expect(first).toBeCloseTo(1.2, 12)
    expect(second).toBeCloseTo(0.6, 12)
    expect(main).toBeCloseTo(1.8, 12)
    expect(returning).toBeCloseTo(1.8, 12)
  })

  it('leaves the first branch alone when the second one joins', () => {
    const alone = readJunction({ ...settings, first: 4, second: 4, joined: false })
    const both = readJunction({ ...settings, first: 4, second: 4 })
    expect(alone).toMatchObject({ main: 3, first: 3, second: 0 })
    expect(both).toMatchObject({ main: 6, first: 3, second: 3 })
  })

  it('reads zero everywhere with the main switch open or no cells', () => {
    for (const off of [{ closed: false }, { cells: 0 }]) {
      expect(readJunction({ ...settings, ...off })).toEqual({ voltage: 0, main: 0, first: 0, second: 0, returning: 0 })
    }
  })

  // The main current comes from the combined resistance, and each branch from its own, so this is a real check.
  it('balances at the fork for every setting of both coils', () => {
    for (let first = 3; first <= 20; first += 0.5) {
      for (let second = 3; second <= 20; second += 0.5) {
        const r = readJunction({ ...settings, first, second })
        expect(Math.abs(netCurrent([r.main], [r.first, r.second]))).toBeLessThan(1e-12)
      }
    }
  })
})

describe('a capacitor at the junction', () => {
  it('starts with everything that arrives being stored', () => {
    expect(chargingAt(0)).toEqual({ arriving: 3, leaving: 0, storing: 3, charge: 0 })
  })

  it('settles until what arrives also leaves', () => {
    const { arriving, leaving, storing } = chargingAt(60)
    expect(arriving).toBeCloseTo(0.75, 9)
    expect(leaving).toBeCloseTo(0.75, 9)
    expect(storing).toBeCloseTo(0, 9)
  })

  it('balances at every moment once the stored current is counted', () => {
    for (let t = 0; t <= CHARGING_TIME; t += 0.1) {
      const { arriving, leaving, storing } = chargingAt(t)
      expect(netCurrent([arriving], [leaving, storing])).toBeCloseTo(0, 12)
    }
  })

  it('stores charge at the rate the stored current says', () => {
    const step = 1e-5
    for (const t of [0.5, 2, 5]) {
      const slope = (chargingAt(t + step).charge - chargingAt(t - step).charge) / (2 * step)
      expect(slope).toBeCloseTo(chargingAt(t).storing, 6)
    }
  })
})

describe('the Truth Map of the fork', () => {
  const mapFor = (source: string) => {
    const parsed = parseFormula(source, KCL_MAP.variables)
    if (!parsed.ok) throw new Error(parsed.error)
    return mapOf(KCL_MAP, parsed.node)
  }

  it('"current splits equally" holds only where the branches nearly match', () => {
    const { holds, total, cells } = mapFor('I/2')
    expect(total).toBe(14_400)
    expect(holds).toBeGreaterThan(0)
    // I/2 is within 5% of I1 when R1/R2 is between 0.9 and 1.1.
    const centre = (index: number, count: number) => 3 + ((index + 0.5) * 17) / count
    const expected = [...cells].map((_, i) => {
      const ratio = centre(i % 160, 160) / centre(Math.floor(i / 160), 90)
      return ratio >= 0.9 && ratio <= 1.1 ? 1 : 0
    })
    expect(holds).toBe(expected.filter(Boolean).length)
  })

  it.each(['I - I2', 'I*R2/(R1+R2)', '12/R1'])('%s holds everywhere', (source) => {
    expect(mapFor(source).holds).toBe(14_400)
  })
})
