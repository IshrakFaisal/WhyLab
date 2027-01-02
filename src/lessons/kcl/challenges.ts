import { CELL_VOLTAGE, COIL_LENGTH, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { netCurrent, readJunction } from '../../simulations/kcl/junction'
import { seededRandom } from '../../utils/random'

/** missing: work out a broken meter. fuse: shortest safe coil. pair: set a total and a split together. */
export type ChallengeKind = 'missing' | 'fuse' | 'pair'
export const CHALLENGES: readonly ChallengeKind[] = ['missing', 'fuse', 'pair']

export type Direction = 'in' | 'out'
export interface Flow {
  direction: Direction
  current: number
}

export interface MissingJob {
  kind: 'missing'
  /** The three working meters, clockwise from the left. */
  known: readonly [Flow, Flow, Flow]
  answer: Flow
}
export interface FuseJob {
  kind: 'fuse'
  first: number
  limit: number
  /** Shortest coil for branch 2 that stays within the limit. */
  answer: number
}
export interface PairJob {
  kind: 'pair'
  total: number
  /** Branch 1 carries this many times as much as branch 2. */
  times: number
  answer: { first: number; second: number }
}
export type Challenge = MissingJob | FuseJob | PairJob

export type Outcome = 'solved' | 'wrong-way' | 'too-high' | 'too-low' | 'blown' | 'wrong-split'

const SUPPLY = MAX_CELLS * CELL_VOLTAGE
const tidy = (value: number) => Number(value.toFixed(2))
const isTidy = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9

/** Coils that carry a tidy current on 12 V, so every answer is exact and worth working out. */
const TIDY_COILS: number[] = []
for (let cm = COIL_LENGTH.min; cm <= COIL_LENGTH.max; cm += COIL_LENGTH.step) if (isTidy(SUPPLY / cm)) TIDY_COILS.push(cm)

const PAIRS = TIDY_COILS.flatMap((first) =>
  [2, 3, 4].filter((times) => TIDY_COILS.includes(first * times)).map((times) => ({ first, times })),
)

/** The same kind and seed always give the same job. Seed 0 is picked by hand. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const random = seededRandom(seed)
  const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!
  switch (kind) {
    case 'missing':
      return seed === 0 ? missing([3, 2, -4]) : missing(randomFlows(random))
    case 'fuse': {
      const first = seed === 0 ? 4 : pick(TIDY_COILS.filter((cm) => cm >= 4))
      const answer = seed === 0 ? 6 : pick(TIDY_COILS.filter((cm) => cm >= 4 && cm <= 16))
      return { kind, first, answer, limit: tidy(SUPPLY / first + SUPPLY / answer) }
    }
    case 'pair': {
      const { first, times } = seed === 0 ? { first: 6, times: 2 } : pick(PAIRS)
      const second = first * times
      return { kind, times, total: tidy(SUPPLY / first + SUPPLY / second), answer: { first, second } }
    }
  }
}

/** Positive currents arrive, negative ones leave. */
function missing(flows: readonly [number, number, number]): MissingJob {
  const toFlow = (current: number): Flow => ({ direction: current > 0 ? 'in' : 'out', current: Math.abs(current) })
  const net = Number((flows[0] + flows[1] + flows[2]).toFixed(1))
  return { kind: 'missing', known: [toFlow(flows[0]), toFlow(flows[1]), toFlow(flows[2])], answer: toFlow(-net) }
}

function randomFlows(random: () => number): [number, number, number] {
  for (;;) {
    const flow = () => ((1 + Math.floor(random() * 40)) / 10) * (random() < 0.5 ? 1 : -1)
    const flows: [number, number, number] = [flow(), flow(), flow()]
    const net = Math.abs(flows[0] + flows[1] + flows[2])
    // Both directions must appear, and the answer must be on the 0.1 A to 6 A scale.
    if (net > 0.05 && net <= 6 && flows.some((f) => f > 0) && flows.some((f) => f < 0)) return flows
  }
}

export function checkMissing({ answer }: MissingJob, guess: Flow): Outcome {
  if (guess.direction !== answer.direction) return 'wrong-way'
  const difference = guess.current - answer.current
  return Math.abs(difference) < 1e-6 ? 'solved' : difference > 0 ? 'too-high' : 'too-low'
}

/** What arrives and what leaves, including the fourth wire. */
export function missingTotals({ known }: MissingJob, fourth: Flow) {
  const flows = [...known, fourth]
  const total = (direction: Direction) => netCurrent(flows.filter((f) => f.direction === direction).map((f) => f.current), [])
  return { arriving: total('in'), leaving: total('out') }
}

export function checkCoils(job: FuseJob | PairJob, first: number, second: number): Outcome {
  const reading = readJunction({ cells: MAX_CELLS, first, second, closed: true, joined: true })
  if (job.kind === 'fuse') {
    if (reading.main > job.limit + 1e-6) return 'blown'
    return second === job.answer ? 'solved' : 'too-low'
  }
  const difference = reading.main - job.total
  if (Math.abs(difference) >= 0.005) return difference > 0 ? 'too-high' : 'too-low'
  return Math.abs(reading.first - job.times * reading.second) < 1e-6 ? 'solved' : 'wrong-split'
}
