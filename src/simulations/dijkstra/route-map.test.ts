import { describe, expect, it } from 'vitest'
import { claimedCost, DETOUR, DIRECT, REBATE, routeMap, trueCost } from './route-map'

const STEPS = Array.from({ length: 20 }, (_, i) => i + 1)
const PRICES = STEPS.flatMap((direct) => STEPS.map((detour) => [direct, detour] as const))
const holds = (claim: Parameters<typeof claimedCost>[0], direct: number, detour: number, paying = false) => claimedCost(claim, direct, detour, paying) === trueCost(direct, detour, paying)

describe('the Truth Map for rules', () => {
  it('breaks "fewest roads" at the textbook point: 10 direct, 1 + 1 by the detour', () => {
    expect(claimedCost('fewest', 10, 2, false)).toBe(10)
    expect(trueCost(10, 2, false)).toBe(2)
  })

  it('breaks the method at the textbook point once a road pays: 2 direct, 5 − 4 by the detour', () => {
    expect(claimedCost('lowest-tag', 2, 1, true)).toBe(2)
    expect(trueCost(2, 1, true)).toBe(1)
  })

  it('holds and fails exactly where the prices say it should', () => {
    for (const [direct, detour] of PRICES) {
      const at = `direct ${direct}, detour ${detour}`
      expect(holds('fewest', direct, detour), at).toBe(direct <= detour)
      expect(holds('lowest-tag', direct, detour), at).toBe(true)
      expect(holds('lowest-tag', direct, detour, true), at).toBe(!(detour < direct && direct < detour + REBATE))
    }
  })

  it('fails "cheapest road next" only between its two edges', () => {
    for (const [direct, detour] of PRICES) {
      // At exactly half, the two roads out of A tie, and the direct one is taken.
      expect(holds('cheapest-next', direct, detour), `direct ${direct}, detour ${detour}`).toBe(direct <= detour / 2 || direct >= detour)
    }
  })

  it('tests every point of the grid', () => {
    const map = routeMap('lowest-tag', false)
    expect(map.total).toBe(DIRECT.count * DETOUR.count)
    expect(map.holds).toBe(map.total)
    expect(routeMap('lowest-tag', true).holds).toBeLessThan(map.total)
  })
})
