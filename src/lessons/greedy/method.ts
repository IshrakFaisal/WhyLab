import { fewestCoins, type Till } from '../../engine/change/change'
import { MACHINES, TRIED } from '../../simulations/greedy/tills'

/** Steps students can put in the method. Two of them are traps. */
export const PIECES = {
  largest: 'Pick the largest coin that still fits',
  smallest: 'Pick the smallest coin',
  pay: 'Pay that coin',
  rest: 'Take its value off what is left to pay',
  full: 'Take its value off the full amount',
} as const
export type Piece = keyof typeof PIECES
export const ROUND = 3

export type Trouble =
  | { kind: 'no-coin' }
  | { kind: 'never-pays' }
  | { kind: 'never-ends'; amount: number; paid: readonly number[] }
  | { kind: 'long'; amount: number; paid: readonly number[]; best: readonly number[] }

/** More rounds than any right method needs for these amounts. */
const ENOUGH = 40
export const TEST_TILL: Till = MACHINES.C

/** Carries out the steps exactly as written, round after round. Null if it never stops. */
function carryOut(steps: readonly Piece[], amount: number): { paid: number[]; ends: boolean } {
  const paid: number[] = []
  let left = amount
  for (let round = 0; left > 0; round += 1) {
    if (round === ENOUGH) return { paid, ends: false }
    let coin = 0
    for (const step of steps) {
      if (step === 'largest') coin = TEST_TILL.filter((c) => c <= left).at(-1)!
      else if (step === 'smallest') coin = TEST_TILL[0]!
      else if (step === 'pay') paid.push(coin)
      else left = (step === 'rest' ? left : amount) - coin
    }
  }
  return { paid, ends: true }
}

/** The first thing wrong with a method, or null if it pays every test amount with the fewest coins. */
export function troubleWith(steps: readonly Piece[]): Trouble | null {
  if (steps[0] !== 'largest' && steps[0] !== 'smallest') return { kind: 'no-coin' }
  if (!steps.includes('pay')) return { kind: 'never-pays' }
  for (let amount = 1; amount <= TRIED; amount += 1) {
    const { paid, ends } = carryOut(steps, amount)
    if (!ends) return { kind: 'never-ends', amount, paid: paid.slice(0, 4) }
    const best = fewestCoins(TEST_TILL, amount)!
    if (paid.length !== best.length) return { kind: 'long', amount, paid, best }
  }
  return null
}
