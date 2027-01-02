import type { Crash } from '../../engine/mechanics/collision'
import { seededRandom } from '../../utils/random'

/** pair: how fast two stuck carts go. mystery: weigh a cart by crashing into it. stop: bring both carts to rest. */
export type ChallengeKind = 'pair' | 'mystery' | 'stop'
export const CHALLENGES: readonly ChallengeKind[] = ['pair', 'mystery', 'stop']

export interface Challenge {
  kind: ChallengeKind
  /** The true crash, with putty. */
  crash: Crash
  answer: number
}

const WHOLE = [1, 1.5, 2, 2.5, 3, 3.5, 4]
const SPEEDS = [0.5, 1, 1.5, 2, 2.5, 3]
const onDial = (value: number) => Number.isInteger(Math.round(value * 1e6) / 5e5)

/** Every crash whose masses, speeds and results all land on a slider step, and where no two carts weigh the same. Answers of 1 or less are left out, as too easy to hit by luck. */
const BANK: Record<ChallengeKind, Challenge[]> = { pair: [], mystery: [], stop: [] }
for (const m1 of WHOLE)
  for (const m2 of WHOLE)
    for (const v1 of SPEEDS) {
      if (m1 === m2) continue
      for (const v2 of [-2, -1, 0]) {
        const pair = (m1 * v1 + m2 * v2) / (m1 + m2)
        if (pair > 1 && onDial(pair) && m2 > 1) BANK[v2 ? 'pair' : 'mystery'].push({ kind: v2 ? 'pair' : 'mystery', crash: { m1, m2, v1, v2, e: 0 }, answer: v2 ? pair : m2 })
      }
      const needed = (m1 * v1) / m2
      if (needed > 1 && needed <= 3 && onDial(needed)) BANK.stop.push({ kind: 'stop', crash: { m1, m2, v1, v2: -needed, e: 0 }, answer: needed })
    }

/** Another seed gives other numbers, and never the same ones twice running. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const bank = BANK[kind]
  const start = Math.floor(seededRandom(CHALLENGES.indexOf(kind) + 11)() * bank.length)
  // 7 steps at a time, so neighbours in the list do not follow each other.
  return bank[(start + seed * 7) % bank.length]!
}
