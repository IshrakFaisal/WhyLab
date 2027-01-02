import { describe, expect, it } from 'vitest'
import { bestBars, BAR_BAG, BARS, type Bag, dearestBars, mostWorth, WEIGHTS } from './bag'
import { changeMap, claimedCoins, tillOf } from './change-map'

describe('the change map', () => {
  it('opens on the puzzle, where largest first fails', () => {
    expect(tillOf(3, 4)).toEqual([1, 3, 4])
    expect(claimedCoins('largest', tillOf(3, 4), 6)).toHaveLength(3)
    expect(claimedCoins('starts', tillOf(3, 4), 6)).toEqual([3, 3])
  })

  it('tests whole coins and amounts only', () => {
    expect(changeMap('largest', 4, false)).toMatchObject({ total: 29 * 40, undefinedCount: 0 })
  })

  it('gives each rule its own ground', () => {
    const share = (claim: Parameters<typeof changeMap>[0], c: number, rival = false) => changeMap(claim, c, rival).holds
    for (const c of [4, 10, 17]) {
      expect(share('starts', c)).toBeGreaterThan(share('largest', c))
      expect(share('largest', c)).toBeGreaterThan(share('smallest', c))
    }
  })

  it('loses ground when a coin is added just below C, even where the coins used to nest', () => {
    expect(claimedCoins('largest', tillOf(5, 10), 18)).toHaveLength(5)
    expect(claimedCoins('largest', tillOf(5, 10, true), 18)).toEqual([10, 5, 1, 1, 1])
    expect(changeMap('largest', 10, true).holds).toBeLessThan(changeMap('largest', 10, false).holds)
  })
})

describe('the bag of spice', () => {
  it('is worth the most with the dearest first, against every way to fill it in whole kilograms', () => {
    for (let bag = 1; bag <= 10; bag += 1) {
      for (const [a, b, c] of [[1, 5, 9], [9, 5, 1], [4, 4, 4], [3, 8, 6], [7, 2, 6]] as const) {
        let most = 0
        for (let inA = 0; inA <= WEIGHTS.A; inA += 1)
          for (let inB = 0; inB <= WEIGHTS.B; inB += 1) {
            const inC = Math.min(WEIGHTS.C, bag - inA - inB)
            if (inC >= 0) most = Math.max(most, inA * a + inB * b + inC * c)
          }
        expect(mostWorth({ bag, a, b, c } satisfies Bag)).toBe(most)
      }
    }
  })

  it('loses with solid bars: 20 against 24', () => {
    expect(dearestBars(BARS, BAR_BAG)).toBe(20)
    expect(bestBars(BARS, BAR_BAG)).toBe(24)
  })
})
