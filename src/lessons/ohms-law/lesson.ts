import type { EndingStep } from '../ending/ending'
import { type BenchSettings, readBench } from '../../simulations/ohms-law/bench'
import type { Focus } from '../../components/bench/InsideWire'
import { type Challenge, type ChallengeKind, type ChallengeResult, checkChallenge, makeChallenge } from './challenges'
import { addReading, type Combination, combine, firstMismatch, isSteady, type Reading, seriesByLength } from './readings'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'

export const CHALLENGES: readonly ChallengeKind[] = ['coil', 'cells', 'fuse']
export const LAST_REASON = 4

/** The two coils measured in the lesson, in cm. */
export const FIRST_COIL = 10
export const SECOND_COIL = 20
const FULL_BATTERY = 12

export type Hunch = 'short' | 'long' | 'same'
export type LongerCoil = 'double' | 'same' | 'half'

export interface LessonState {
  stage: number
  /** Furthest stage reached. Students can go back to any stage up to this one. */
  furthest: number
  bench: BenchSettings
  hunch: Hunch | null
  explored: { glowed: boolean; darkened: boolean }
  /** Cells in use when the coil last glowed. */
  glowCells: number
  prediction: { current: number; longer: LongerCoil | null; locked: boolean }
  readings: Reading[]
  combination: Combination | null
  ratioFound: boolean
  rule: { text: string; mismatch: ReturnType<typeof firstMismatch> } | null
  /** Step within the explanation. */
  reason: number
  challenge: {
    index: number
    seed: number
    current: Challenge
    result: { outcome: ChallengeResult; current: number } | null
  }
  finished: boolean
  /** Step within the ending. */
  ending: EndingStep
}

export type LessonAction =
  | { type: 'go'; stage: number }
  | { type: 'bench'; changes: Partial<BenchSettings> }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'predict'; current?: number; longer?: LongerCoil }
  | { type: 'lockPrediction' }
  | { type: 'record' }
  | { type: 'combine'; operator: Combination }
  | { type: 'testRule'; rule: string }
  | { type: 'reason'; step: number }
  | { type: 'retry' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const BENCH_AT_START: Record<number, Partial<BenchSettings>> = {
  [WONDER]: { cells: 8, closed: false },
  [EXPLORE]: { cells: 2, length: 12 },
  [PREDICT]: { cells: 4, length: FIRST_COIL },
  [MEASURE]: { cells: 1, length: FIRST_COIL },
  [DISCOVER]: { cells: 4, length: FIRST_COIL },
  [EXPLAIN]: { cells: 8, length: FIRST_COIL },
}

const benchFor = (stage: number): BenchSettings => ({
  cells: 4,
  length: FIRST_COIL,
  closed: true,
  material: 'nichrome',
  ...BENCH_AT_START[stage],
})

export function startLesson(): LessonState {
  return {
    stage: WONDER,
    furthest: WONDER,
    bench: benchFor(WONDER),
    hunch: null,
    explored: { glowed: false, darkened: false },
    glowCells: 0,
    prediction: { current: 0.6, longer: null, locked: false },
    readings: [],
    combination: null,
    ratioFound: false,
    rule: null,
    reason: 0,
    challenge: { index: 0, seed: 0, current: makeChallenge('coil', 0), result: null },
    finished: false,
    ending: 'solved',
  }
}

export const takeReading = (bench: BenchSettings): Reading => {
  const { voltage, current } = readBench(bench)
  return { voltage, current, length: bench.length, material: bench.material }
}

/** Measured at least `count` voltages on this coil, including the full battery. */
function setComplete(readings: readonly Reading[], length: number, count: number) {
  const set = readings.filter((r) => r.length === length)
  return set.length >= count && set.some((r) => r.voltage === FULL_BATTERY)
}

export const FIRST_SET = 4
export const SECOND_SET = 3
export const firstSetDone = (state: LessonState) => setComplete(state.readings, FIRST_COIL, FIRST_SET)
export const secondSetDone = (state: LessonState) => setComplete(state.readings, SECOND_COIL, SECOND_SET)

/** What the student may touch, and what the bench draws attention to. */
export function benchView(state: LessonState): {
  unlocked: { cells?: boolean; length?: boolean; closed?: boolean }
  showOhms: boolean
  focus: Focus
  hints: boolean
} {
  const view = { showOhms: state.ratioFound, focus: null, hints: false }
  if (state.ending === 'found') return { ...view, showOhms: true, unlocked: { cells: true, length: true } }
  switch (state.stage) {
    case WONDER:
      return { ...view, unlocked: { closed: state.hunch !== null } }
    case EXPLORE:
      return { ...view, unlocked: { cells: true, length: true, closed: true }, hints: !state.explored.glowed }
    case PREDICT:
      return { ...view, unlocked: {} }
    case MEASURE:
      return { ...view, unlocked: { cells: true, closed: true, length: firstSetDone(state) } }
    case EXPLAIN:
      return {
        unlocked: { cells: true, length: true, closed: true },
        showOhms: state.reason >= 3,
        focus: (['push', 'drift', 'count'] as const)[state.reason] ?? null,
        hints: false,
      }
    case APPLY: {
      const open = state.challenge.result === null && !state.finished
      const findCells = state.challenge.current.kind === 'cells'
      return { ...view, showOhms: true, unlocked: { closed: open, cells: open && findCells, length: open && !findCells } }
    }
    default:
      return { ...view, unlocked: { cells: true, length: true, closed: true } }
  }
}

export function canContinue(state: LessonState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.bench.closed
    case EXPLORE:
      return state.explored.glowed && state.explored.darkened
    case PREDICT:
      return state.prediction.locked
    case MEASURE:
      return firstSetDone(state) && secondSetDone(state)
    case DISCOVER:
      return state.rule?.mismatch === null
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

export function lessonReducer(state: LessonState, action: LessonAction): LessonState {
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'bench':
      return changeBench(state, action.changes)
    case 'hunch':
      return state.bench.closed ? state : { ...state, hunch: action.hunch }
    case 'predict': {
      if (state.prediction.locked) return state
      const { current = state.prediction.current, longer = state.prediction.longer } = action
      return { ...state, prediction: { current, longer, locked: false } }
    }
    case 'lockPrediction':
      return state.prediction.longer ? { ...state, prediction: { ...state.prediction, locked: true } } : state
    case 'record': {
      const reading = takeReading(state.bench)
      return reading.current > 0 ? { ...state, readings: addReading(state.readings, reading) } : state
    }
    case 'combine': {
      const steady = seriesByLength(state.readings).every((s) => isSteady(s.readings.map((r) => combine(action.operator, r))))
      return { ...state, combination: action.operator, ratioFound: state.ratioFound || steady }
    }
    case 'testRule':
      return { ...state, rule: { text: action.rule, mismatch: firstMismatch(action.rule, state.readings) } }
    case 'reason': {
      const step = Math.min(LAST_REASON, Math.max(0, action.step))
      // The last step compares materials on a short coil, where the difference is easy to see.
      const bench: BenchSettings =
        step === LAST_REASON ? { ...state.bench, cells: 8, length: 4, closed: true } : { ...state.bench, material: 'nichrome' }
      return { ...state, reason: step, bench }
    }
    case 'retry':
      return { ...state, bench: { ...state.bench, closed: false }, challenge: { ...state.challenge, result: null } }
    case 'newNumbers':
      return setChallenge(state, state.challenge.index, state.challenge.seed + 1)
    case 'nextChallenge': {
      if (state.challenge.result?.outcome !== 'solved') return state
      const next = state.challenge.index + 1
      return next < CHALLENGES.length ? setChallenge(state, next, state.challenge.seed) : { ...state, finished: true }
    }
    case 'ending':
      if (!state.finished) return state
      // Once the law has its name, the circuit runs so the student can play with it.
      return { ...state, ending: action.step, bench: action.step === 'found' ? { cells: 8, length: 6, closed: true, material: 'nichrome' } : state.bench }
    case 'restart':
      return startLesson()
  }
}

function enterStage(state: LessonState, stage: number): LessonState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), bench: benchFor(stage), finished: false, ending: 'solved' as const }
  if (stage === DISCOVER && !(firstSetDone(state) && secondSetDone(state))) {
    return { ...entered, readings: sampleReadings().reduce(addReading, state.readings) }
  }
  if (stage === EXPLAIN) return { ...entered, reason: 0 }
  if (stage === APPLY) return setChallenge(entered, 0, state.challenge.seed)
  return entered
}

/** Readings for a student who skipped ahead, taken from the same circuit model. */
function sampleReadings(): Reading[] {
  const take = (cells: number, length: number) => takeReading({ cells, length, closed: true, material: 'nichrome' })
  return [...[2, 4, 6, 8].map((cells) => take(cells, FIRST_COIL)), ...[4, 6, 8].map((cells) => take(cells, SECOND_COIL))]
}

function setChallenge(state: LessonState, index: number, seed: number): LessonState {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  return {
    ...state,
    bench: { ...current.start, closed: false, material: 'nichrome' },
    challenge: { index, seed, current, result: null },
  }
}

function changeBench(state: LessonState, changes: Partial<BenchSettings>): LessonState {
  const { unlocked } = benchView(state)
  const bench = { ...state.bench }
  if (changes.cells !== undefined && unlocked.cells) bench.cells = changes.cells
  if (changes.length !== undefined && unlocked.length) bench.length = changes.length
  if (changes.closed !== undefined && unlocked.closed) bench.closed = changes.closed
  if (changes.material !== undefined && state.stage === EXPLAIN) bench.material = changes.material

  const { current } = readBench(bench)
  if (state.stage === EXPLORE) {
    const glowing = current >= 2
    const dark = bench.closed && current < 1 && state.glowCells > 0 && bench.cells >= state.glowCells
    return {
      ...state,
      bench,
      glowCells: glowing ? bench.cells : state.glowCells,
      explored: {
        glowed: state.explored.glowed || glowing,
        darkened: state.explored.darkened || dark,
      },
    }
  }
  if (state.stage === APPLY && !state.finished && bench.closed && !state.bench.closed) {
    const outcome = checkChallenge(state.challenge.current, current, bench.length)
    return {
      ...state,
      bench: { ...bench, closed: outcome !== 'blown' },
      challenge: { ...state.challenge, result: { outcome, current } },
    }
  }
  return { ...state, bench }
}
