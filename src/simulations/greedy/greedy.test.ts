import { describe, expect, it } from 'vitest'
import { bestTable, fewestCoins, firstWaste, largestFirst, nests, nextTrade, smallestFirst, type Till, tradeUp, validateChange } from '../../engine/change/change'
import { changeEngine, countsOf, EVERYDAY, findFailure, generateChange, isSafe, MACHINES, OLD_BRITISH, testsOf, TRIED } from './tills'

const total = (coins: readonly number[]) => coins.reduce((sum, coin) => sum + coin, 0)

/** Tries every pile, without the table the engine uses. */
function exhaustive(till: Till, amount: number): number {
  if (amount === 0) return 0
  return Math.min(...till.filter((coin) => coin <= amount).map((coin) => 1 + exhaustive(till, amount - coin)))
}

describe('paying with the largest coin first', () => {
  it('uses 3 coins for 6 where 2 are enough', () => {
    expect(largestFirst([1, 3, 4], 6)).toEqual({ coins: [4, 1, 1], left: 0 })
    expect(fewestCoins([1, 3, 4], 6)).toEqual([3, 3])
  })

  it('wastes a coin on 48 old British pence', () => {
    expect(largestFirst(OLD_BRITISH, 48).coins).toEqual([30, 12, 6])
    expect(fewestCoins(OLD_BRITISH, 48)).toEqual([24, 24])
    expect(firstWaste(OLD_BRITISH)).toBe(48)
  })

  it('can get stuck without a 1 coin', () => {
    expect(largestFirst([3, 4], 6)).toEqual({ coins: [4], left: 2 })
    expect(fewestCoins([3, 4], 6)).toEqual([3, 3])
    expect(fewestCoins([3, 4], 5)).toBeNull()
  })

  it('is safe for everyday coins, though 5 is not a multiple of 2', () => {
    expect(nests(EVERYDAY)).toBe(false)
    expect(isSafe(EVERYDAY)).toBe(true)
  })
})

describe('the trusted method', () => {
  it('agrees with trying every pile', () => {
    for (let seed = 0; seed < 25; seed += 1) {
      const { till } = generateChange(seed)
      for (let amount = 1; amount <= 18; amount += 1) expect(bestTable(till, amount)[amount]!.count).toBe(exhaustive(till, amount))
    }
  })

  it('always pays the exact amount', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const change = changeEngine.generate(seed)
      expect(changeEngine.validate(change)).toEqual([])
      expect(total(changeEngine.run(change)!)).toBe(change.amount)
      expect(total(largestFirst(change.till, change.amount).coins)).toBe(change.amount)
    }
    for (const change of changeEngine.boundaryCases()) expect(changeEngine.validate(change)).toEqual([])
  })

  it('finds the first wasted coin below the two largest coins together, as the theorem says', () => {
    for (let a = 2; a <= 14; a += 1) {
      for (let b = a + 1; b <= 15; b += 1) {
        const far = countsOf([1, a, b], 150).find(({ machine, fewest }) => machine > fewest)
        expect(firstWaste([1, a, b])).toBe(far?.amount ?? null)
      }
    }
  })

  it('explains bad input', () => {
    expect(validateChange([], 5)).toHaveLength(1)
    expect(validateChange([1, 2.5], 5)).toHaveLength(1)
    expect(validateChange([3, 3], 5)).toHaveLength(1)
    expect(validateChange([1], -1)).toHaveLength(1)
  })
})

describe('the three machines', () => {
  const wastes = (till: Till) => countsOf(till, TRIED).filter(({ machine, fewest }) => machine > fewest).map(({ amount }) => amount)
  it('wastes coins on A and B, never on C', () => {
    expect(wastes(MACHINES.A)[0]).toBe(12)
    expect(wastes(MACHINES.B)[0]).toBe(10)
    expect(wastes(MACHINES.C)).toEqual([])
  })
})

describe('rules', () => {
  it('breaks every rule but one, on the smallest failing payment', () => {
    expect(findFailure({ method: 'largest', scope: 'any' })).toMatchObject({ till: [1, 3, 4], amount: 6, paid: [4, 1, 1], best: [3, 3] })
    expect(findFailure({ method: 'largest', scope: 'double' })).toMatchObject({ till: [1, 4, 9], amount: 12, paid: [9, 1, 1, 1], best: [4, 4, 4] })
    for (const scope of ['any', 'double', 'nested'] as const) expect(findFailure({ method: 'smallest', scope })).toMatchObject({ amount: 2, paid: [1, 1], best: [2] })
    expect(findFailure({ method: 'largest', scope: 'nested' })).toBeNull()
  })

  it('counts its tests', () => {
    expect(testsOf('any')).toBe(91 * 40)
    expect(testsOf('nested')).toBeGreaterThan(500)
  })
})

describe('trading up', () => {
  it('ends at the largest-first payment whatever the pile, and saves coins each time', () => {
    const till = MACHINES.C
    for (let ones = 0; ones < 14; ones += 1) {
      for (let threes = 0; threes < 6; threes += 1) {
        let pile: readonly number[] = [...Array<number>(threes).fill(3), ...Array<number>(ones).fill(1)]
        const amount = total(pile)
        for (let trade = nextTrade(till, pile); trade; trade = nextTrade(till, pile)) {
          const next = tradeUp(pile, trade)
          expect(total(next)).toBe(amount)
          expect(next.length).toBeLessThan(pile.length)
          pile = next
        }
        expect(pile).toEqual(largestFirst(till, amount).coins)
      }
    }
  })

  it('finds no swap in two 3s when the next coin is 4', () => {
    expect(nextTrade([1, 3, 4], [3, 3])).toBeNull()
  })
})

it('pays in 1s when the smallest coin goes first', () => {
  expect(smallestFirst([1, 3, 4], 6).coins).toEqual([1, 1, 1, 1, 1, 1])
})
