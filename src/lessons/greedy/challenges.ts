import { fewestCoins, firstWaste, type Till } from '../../engine/change/change'
import { seededRandom } from '../../utils/random'

/** pay: use the method on a new till. break: find an amount it gets wrong. mint: choose a coin that makes it safe. */
export type ChallengeKind = 'pay' | 'break' | 'mint'
export const CHALLENGES: readonly ChallengeKind[] = ['pay', 'break', 'mint']
/** Largest amount or coin the last two jobs ask for. */
export const MAX_ANSWER = 30

export interface PayJob {
  kind: 'pay'
  till: Till
  amount: number
  fewest: number
}
export interface BreakJob {
  kind: 'break'
  till: Till
}
export interface MintJob {
  kind: 'mint'
  /** The two coins already in use. The student adds the third. */
  till: Till
}
export type Challenge = PayJob | BreakJob | MintJob

const pick = (random: () => number, low: number, high: number) => low + Math.floor(random() * (high - low + 1))

function payJob(seed: number): PayJob {
  const random = seededRandom(seed * 1000 + 7)
  for (;;) {
    const second = pick(random, 2, 5)
    const third = second * pick(random, 2, 4)
    const till = [1, second, third, third * pick(random, 2, 3)]
    const amount = pick(random, 25, 60)
    const fewest = fewestCoins(till, amount)!
    if (till[3]! <= 30 && fewest.length <= 8 && new Set(fewest).size === 4) return { kind: 'pay', till, amount, fewest: fewest.length }
  }
}

function breakJob(seed: number): BreakJob {
  const random = seededRandom(seed * 1000 + 11)
  for (;;) {
    const second = pick(random, 3, 9)
    const till = [1, second, pick(random, second + 1, 14)]
    const waste = firstWaste(till)
    if (waste && waste >= 8 && waste <= MAX_ANSWER - 4) return { kind: 'break', till }
  }
}

export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  if (kind === 'pay') return payJob(seed)
  if (kind === 'break') return breakJob(seed)
  return { kind: 'mint', till: [1, 3 + ((seed * 2 + 1) % 5)] }
}
