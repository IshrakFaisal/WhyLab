import { CELL_VOLTAGE, COIL_LENGTH, MAX_CELLS, OHMS_PER_CM } from '../../simulations/ohms-law/bench'
import { seededRandom } from '../../utils/random'

/** coil: find the length. cells: find the voltage. fuse: find the shortest safe length. */
export type ChallengeKind = 'coil' | 'cells' | 'fuse'

export interface Position {
  cells: number
  length: number
}

export interface Challenge {
  kind: ChallengeKind
  /** Current to reach, or the fuse's limit, in amperes. */
  target: number
  answer: Position
  start: Position
}

export type ChallengeResult = 'solved' | 'too-low' | 'too-high' | 'blown'

/** Hand-picked numbers for the first attempt (seed 0). */
const FIRST: Record<ChallengeKind, Position> = {
  coil: { cells: 6, length: 6 },
  cells: { cells: 4, length: 8 },
  fuse: { cells: 7, length: 3.5 },
}

const START: Record<ChallengeKind, Position> = {
  coil: { cells: 0, length: 14 },
  cells: { cells: 1, length: 0 },
  fuse: { cells: 0, length: 18 },
}

const currentAt = ({ cells, length }: Position) => (cells * CELL_VOLTAGE) / (length * OHMS_PER_CM)

/** Every setting whose current is a tidy number, so the answer is exact and worth working out. */
const TIDY: Position[] = []
for (let cells = 2; cells <= MAX_CELLS; cells += 1) {
  for (let length = COIL_LENGTH.min + COIL_LENGTH.step; length <= 12; length += COIL_LENGTH.step) {
    const hundredths = currentAt({ cells, length }) * 100
    if (Math.abs(hundredths - Math.round(hundredths)) < 1e-9 && hundredths >= 40) TIDY.push({ cells, length })
  }
}

/** The same kind and seed always give the same challenge. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const answer = seed === 0 ? FIRST[kind] : TIDY[Math.floor(seededRandom(seed)() * TIDY.length)]!
  const start = { ...START[kind] }
  // The part the student is given is set up for them; the other part is theirs to find.
  if (kind === 'cells') start.length = answer.length
  else start.cells = answer.cells
  return { kind, answer, start, target: Number(currentAt(answer).toFixed(2)) }
}

export function checkChallenge({ kind, target, answer }: Challenge, current: number, length: number): ChallengeResult {
  const difference = current - target
  if (Math.abs(difference) < 1e-6) return 'solved'
  if (difference > 0) return kind === 'fuse' ? 'blown' : 'too-high'
  return kind === 'fuse' && length === answer.length ? 'solved' : 'too-low'
}
