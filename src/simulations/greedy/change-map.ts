import { bestTable, largestFirst, smallestFirst, type Till } from '../../engine/change/change'
import type { SubjectAxis } from '../../engine/truth-map/subject'
import { computeTruthMap } from '../../engine/truth-map/truth-map'

/** A till with a 1 and two coins of the student's choice. With `rival`, one more coin sits just below coin C. */
export const tillOf = (b: number, c: number, rival = false): Till => [...new Set([1, b, c, ...(rival ? [c - 1] : [])])].sort((x, y) => x - y)

/** Starts with each coin in turn, goes on with the largest that fits, and keeps the shortest payment. */
function everyStart(till: Till, amount: number): readonly number[] {
  const tries = till.filter((coin) => coin <= amount).map((coin) => [coin, ...largestFirst(till, amount - coin).coins])
  return tries.reduce((best, next) => (next.length <= best.length ? next : best))
}

export const CLAIMS = [
  { id: 'largest', label: 'Largest coin first always uses the fewest coins', pay: (till: Till, amount: number) => largestFirst(till, amount).coins },
  { id: 'starts', label: 'Start once with each coin, then go largest first. The shortest of those is always the fewest', pay: everyStart },
  { id: 'smallest', label: 'Smallest coin first always uses the fewest coins', pay: (till: Till, amount: number) => smallestFirst(till, amount).coins },
] as const
export type ClaimId = (typeof CLAIMS)[number]['id']

/** Axes end half a step outside, so every grid point is a whole number. */
const whole = (low: number, high: number) => ({ min: low - 0.5, max: high + 0.5, count: high - low + 1, unit: '', unitName: '', step: 1 })
export const COIN_B: SubjectAxis = { ...whole(2, 30), name: 'Coin B', ticks: [2, 5, 10, 15, 20, 25, 30], start: 3 }
export const AMOUNT: SubjectAxis = { ...whole(1, 40), name: 'Amount', ticks: [1, 10, 20, 30, 40], start: 6 }
export const COIN_C = { min: 2, max: 30, step: 1, start: 4 }

export const claimedCoins = (claim: ClaimId, till: Till, amount: number) => CLAIMS.find(({ id }) => id === claim)!.pay(till, amount)

export function changeMap(claim: ClaimId, c: number, rival: boolean) {
  const tables = new Map<number, ReturnType<typeof bestTable>>()
  const tableFor = (b: number) => tables.get(b) ?? tables.set(b, bestTable(tillOf(b, c, rival), 40)).get(b)!
  return computeTruthMap({
    x: COIN_B,
    y: AMOUNT,
    tolerance: 0,
    claim: (b, amount) => ({ ok: true, value: claimedCoins(claim, tillOf(Math.round(b), c, rival), Math.round(amount)).length }),
    model: (b, amount) => tableFor(Math.round(b))[Math.round(amount)]!.count,
  })
}
