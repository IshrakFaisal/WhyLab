import { allFollowed, atCrossing, benchAt } from '../../simulations/newton-raphson/bench'
import type { CurveSpec, Start } from '../../simulations/newton-raphson/curves'
import { lineAt } from '../../simulations/newton-raphson/lines'
import { seededRandom } from '../../utils/random'

/** land: read one line. root: a square root without a root key. rescue: find a start that gets somewhere. */
export type ChallengeKind = 'land' | 'root' | 'rescue'
export const CHALLENGES: readonly ChallengeKind[] = ['land', 'root', 'rescue']

export interface Challenge {
  kind: ChallengeKind
  at: Start
  /** Where the first line lands. For a rescue, any start that works will do. */
  answer: number
}

/** Lines a rescued start may use. */
export const RESCUE_LINES = 6
export const DIALS = {
  land: { min: -3, max: 3, step: 0.05 },
  root: { min: 1, max: 4, step: 0.05 },
  rescue: { min: -3, max: 3, step: 0.1 },
}

const job = (kind: ChallengeKind, spec: CurveSpec, start: number): Challenge => ({ kind, at: { spec, start }, answer: Number(lineAt({ spec, start }).next.toFixed(9)) })

/** Jobs whose answers all land on a slider step. */
const BANK: Record<ChallengeKind, readonly Challenge[]> = {
  land: [-2, 2].flatMap((start) => [-5, -2.5, -1.5, 0.5, 1.5, 2.5, 3.5, 5].map((c) => job('land', { kind: 'cubic', c }, start))).filter(({ at, answer }) => Math.abs(answer - at.start) > 0.14),
  root: [
    [5, 2],
    [7, 2.5],
    [6, 2],
    [8, 2.5],
    [7, 2],
    [6, 2.5],
  ].map(([c, start]) => job('root', { kind: 'square', c: c! }, start!)),
  // From 0, every one of these fails to get there in time.
  rescue: [2, 2.5, 1.5].map((c) => job('rescue', { kind: 'cubic', c }, 0)),
}

/** Another seed gives other numbers, and never the same ones twice running. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const bank = BANK[kind]
  const start = Math.floor(seededRandom(CHALLENGES.indexOf(kind) + 11)() * bank.length)
  return bank[(start + seed) % bank.length]!
}

export const allChallenges = () => CHALLENGES.flatMap((kind) => BANK[kind])

/** Whether a start reaches the crossing in time, as far as the eye can tell. */
export const rescues = (spec: CurveSpec, start: number) => atCrossing(allFollowed(benchAt({ spec, start }), RESCUE_LINES)) !== null
