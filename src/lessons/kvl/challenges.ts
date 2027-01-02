import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { LOOP_COIL, type LoopSettings, netVoltage, readLoop, type Three } from '../../simulations/kvl/loop'
import { seededRandom } from '../../utils/random'

/** missing: a broken meter in a loop with two batteries. tap: set one coil's voltage. build: a whole loop to order. */
export type ChallengeKind = 'missing' | 'tap' | 'build'
export const CHALLENGES: readonly ChallengeKind[] = ['missing', 'tap', 'build']

export interface MissingJob {
  kind: 'missing'
  /** Cells in each battery. */
  first: number
  second: number
  /** The second battery pushes against the first. */
  opposing: boolean
  known: number
  answer: number
}
export interface TapJob {
  kind: 'tap'
  fixed: readonly [number, number]
  target: number
  answer: number
}
export interface BuildJob {
  kind: 'build'
  current: number
  drops: Three<number>
  answer: { cells: number; coils: Three<number> }
}
export type Challenge = MissingJob | TapJob | BuildJob
export type Outcome = 'solved' | 'too-high' | 'too-low' | 'wrong-battery' | 'wrong-coils'

const SUPPLY = MAX_CELLS * CELL_VOLTAGE
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
const isHalf = (volts: number) => near(volts * 2, Math.round(volts * 2))

const COILS = Array.from({ length: LOOP_COIL.max - LOOP_COIL.min + 1 }, (_, i) => LOOP_COIL.min + i)
const THREES: Three<number>[] = COILS.flatMap((a) => COILS.flatMap((b) => COILS.map((c) => [a, b, c] as const)))

/** Only jobs whose voltages come out to the nearest half volt, and where equal sharing is the wrong answer. */
const TAPS = THREES.filter(([a, b, c]) => c < LOOP_COIL.max && isHalf((SUPPLY * c) / (a + b + c)) && 3 * c !== a + b + c)
const BUILDS = [0.5, 1, 1.5, 2].flatMap((current) =>
  THREES.filter(([a, b, c]) => {
    const cells = (current * (a + b + c)) / CELL_VOLTAGE
    return near(cells, Math.round(cells)) && cells < MAX_CELLS && new Set([a, b, c]).size === 3
  }).map((coils) => ({ current, coils })),
)

/** The same kind and seed always give the same job. Seed 0 is picked by hand. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const random = seededRandom(seed)
  const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!
  switch (kind) {
    case 'missing': {
      if (seed === 0) return missing(6, 2, true, 2)
      const first = pick([4, 5, 6, 7, 8])
      const second = pick([1, 2, 3])
      const opposing = random() < 0.6
      const push = (first + (opposing ? -second : second)) * CELL_VOLTAGE
      // Leaves at least half a volt for the broken meter.
      const known = (1 + Math.floor(random() * (Math.min(12, push * 2) - 1))) / 2
      return missing(first, second, opposing, known)
    }
    case 'tap': {
      const [a, b, c] = seed === 0 ? ([5, 4, 3] as const) : pick(TAPS)
      return { kind, fixed: [a, b], answer: c, target: Math.round((2 * SUPPLY * c) / (a + b + c)) / 2 }
    }
    case 'build': {
      const { current, coils } = seed === 0 ? { current: 1, coils: [2, 3, 4] as const } : pick(BUILDS)
      const [a, b, c] = coils
      const cells = Math.round((current * (a + b + c)) / CELL_VOLTAGE)
      return { kind, current, drops: [a * current, b * current, c * current], answer: { cells, coils } }
    }
  }
}

const missing = (first: number, second: number, opposing: boolean, known: number): MissingJob => ({
  kind: 'missing',
  first,
  second,
  opposing,
  known,
  answer: netVoltage([first * CELL_VOLTAGE, (opposing ? -1 : 1) * second * CELL_VOLTAGE, -known]),
})

/** Level at the end of a walk from the first battery, if the broken meter read `guess`. */
export const walkEnd = ({ answer }: MissingJob, guess: number) => netVoltage([answer, -guess])

export const checkMissing = (job: MissingJob, guess: number): Outcome =>
  near(guess, job.answer) ? 'solved' : guess > job.answer ? 'too-high' : 'too-low'

export function checkLoop(job: TapJob | BuildJob, settings: LoopSettings): Outcome {
  const { supply, drops } = readLoop({ ...settings, closed: true })
  if (job.kind === 'tap') return near(drops[2], job.target) ? 'solved' : drops[2] > job.target ? 'too-high' : 'too-low'
  if (!near(supply, netVoltage(job.drops))) return 'wrong-battery'
  // Scaling every coil would keep the shares but change the current, so the coils themselves must match.
  return settings.coils.every((cm, i) => cm === job.answer.coils[i]) ? 'solved' : 'wrong-coils'
}
