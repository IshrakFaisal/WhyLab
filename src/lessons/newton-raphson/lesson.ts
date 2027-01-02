import { parseFormula } from '../../engine/expression-parser/parse'
import { allFollowed, atCrossing, backed, benchAt, type BenchState, followed, guessOf } from '../../simulations/newton-raphson/bench'
import { type CurveSpec, LOOPING, ROOT_TWO, type Start } from '../../simulations/newton-raphson/curves'
import { findMiss, LINE_VARIABLES, lineAt, type LineFailure } from '../../simulations/newton-raphson/lines'
import { findLostStart, type StartClaim, type StartFailure } from '../../simulations/newton-raphson/starts'
import type { EndingStep } from '../ending/ending'
import { DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, makeChallenge, RESCUE_LINES, rescues } from './challenges'

export const ZOOM_REASON = 0
export const GAP_REASON = 3
export const LOST_REASON = 4
export const LAST_REASON = LOST_REASON

/** Lines followed in the opening puzzle. */
export const OPENING_LINES = 4
export const OPENING: Start = { spec: ROOT_TWO, start: 1 }
/** The line students predict. Height 6, slope 6. */
export const FIRST_LINE: Start = { spec: { kind: 'square', c: 3 }, start: 3 }
/** The same height, but a slope of 10. */
export const STEEP_LINE: Start = { spec: LOOPING, start: 2 }
/** The line the explanation takes apart. Height 2, slope 4. */
export const WHY: Start = { spec: ROOT_TWO, start: 2 }
/** Stands straight up where it crosses zero, so no start gets there. */
export const UPRIGHT: Start = { spec: { kind: 'upright', c: 0 }, start: 0.5 }

export type Hunch = 2 | 5 | 11
export type Steeper = 'nearer' | 'same' | 'further'

export interface NewtonState {
  stage: number
  furthest: number
  hunch: Hunch | null
  bench: BenchState
  /** Goals reached while exploring. */
  met: readonly boolean[]
  prediction: { lands: number; steeper: Steeper | null; saved: boolean }
  /** Lines followed while measuring, oldest first. */
  readings: readonly Start[]
  source: string
  verdict: LineFailure | null
  found: boolean
  reason: number
  zoom: number
  /** The claim about where to start, and the start that broke it. */
  lost: { claim: StartClaim | null; tested: boolean; failure: StartFailure | null }
  challenge: { index: number; seed: number; current: Challenge; answer: number; result: 'solved' | 'too-high' | 'too-low' | 'lost' | null }
  finished: boolean
  ending: EndingStep
}

export type NewtonAction =
  | { type: 'go'; stage: number }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'start'; value: number }
  | { type: 'lift'; c: number }
  | { type: 'load'; at: Start }
  | { type: 'follow' }
  | { type: 'back' }
  | { type: 'predict'; lands?: number; steeper?: Steeper }
  | { type: 'savePrediction' }
  | { type: 'write'; source: string }
  | { type: 'testFormula' }
  | { type: 'reason'; step: number }
  | { type: 'zoom'; value: number }
  | { type: 'claim'; claim: StartClaim }
  | { type: 'testClaim' }
  | { type: 'answer'; value: number }
  | { type: 'check' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const sameSpec = (a: CurveSpec, b: CurveSpec) => a.kind === b.kind && a.c === b.c
const sameStart = (a: Start, b: Start) => sameSpec(a.spec, b.spec) && Math.abs(a.start - b.start) < 1e-9

/** What students try to make happen, in the order of the goals on the page. */
export const EXPLORE_GOALS: readonly ((bench: BenchState) => boolean)[] = [
  (bench) => bench.start > 0 && bench.start < 1 && (atCrossing(bench) ?? 0) > 0,
  (bench) => (atCrossing(bench) ?? 0) < 0,
  (bench) => bench.stuck,
]

/** Kinds of line the table needs before a pattern shows. */
export const MEASURE_GOALS: readonly ((at: Start) => boolean)[] = [
  (at) => sameStart(at, FIRST_LINE),
  (at) => sameStart(at, STEEP_LINE),
  (at) => lineAt(at).height < -0.01,
]

const challengeAt = (index: number, seed: number): NewtonState['challenge'] => ({ index, seed, current: makeChallenge(CHALLENGES[index]!, seed), answer: 0, result: null })
const withJob = (state: NewtonState, index: number, seed: number): NewtonState => {
  const challenge = challengeAt(index, seed)
  return { ...state, challenge, bench: benchAt(challenge.current.at) }
}

export const startNewton = (): NewtonState => ({
  stage: WONDER,
  furthest: WONDER,
  hunch: null,
  bench: benchAt(OPENING),
  met: EXPLORE_GOALS.map(() => false),
  prediction: { lands: 3, steeper: null, saved: false },
  readings: [],
  source: 'x - f',
  verdict: null,
  found: false,
  reason: 0,
  zoom: 1,
  lost: { claim: null, tested: false, failure: null },
  challenge: challengeAt(0, 0),
  finished: false,
  ending: 'solved',
})

export const measured = ({ readings }: NewtonState) => MEASURE_GOALS.map((goal) => readings.some(goal))

export function canContinue(state: NewtonState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.hunch !== null && state.bench.rounds >= OPENING_LINES
    case EXPLORE:
      return state.met.every(Boolean)
    case PREDICT:
      return state.prediction.saved
    case MEASURE:
      return measured(state).every(Boolean)
    case DISCOVER:
      return state.found
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

export const readStep = (source: string) => parseFormula(source, LINE_VARIABLES, { target: 'the next guess', example: 'x - f' })

export function newtonReducer(state: NewtonState, action: NewtonAction): NewtonState {
  const { challenge, bench } = state
  const change = (changes: Partial<NewtonState['challenge']>): NewtonState => ({ ...state, challenge: { ...challenge, ...changes } })
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'hunch':
      return state.hunch ? state : { ...state, hunch: action.hunch }
    case 'start':
      return { ...state, bench: benchAt({ ...bench, start: action.value }) }
    case 'lift':
      return { ...state, bench: benchAt({ ...bench, spec: { ...bench.spec, c: action.c } }) }
    case 'load':
      return { ...state, bench: benchAt(action.at) }
    case 'follow':
      return follow(state)
    case 'back':
      return { ...state, bench: backed(bench) }
    case 'predict': {
      if (state.prediction.saved) return state
      const { type: _, ...changes } = action
      return { ...state, prediction: { ...state.prediction, ...changes } }
    }
    case 'savePrediction':
      return state.prediction.steeper ? { ...state, prediction: { ...state.prediction, saved: true } } : state
    case 'write':
      return state.found ? state : { ...state, source: action.source, verdict: null }
    case 'testFormula': {
      const parsed = readStep(state.source)
      if (!parsed.ok || state.found) return state
      const verdict = findMiss(parsed.node)
      return verdict ? { ...state, verdict, bench: { ...benchAt(verdict.at), rounds: 1 } } : { ...state, verdict: null, found: true, bench: benchAt(WHY) }
    }
    case 'reason':
      return atReason(state, action.step)
    case 'zoom':
      return { ...state, zoom: action.value }
    case 'claim':
      return { ...state, lost: { claim: action.claim, tested: false, failure: null } }
    case 'testClaim': {
      const { claim } = state.lost
      if (!claim) return state
      const failure = findLostStart(claim)
      // A start that holds up leaves the bench alone.
      return { ...state, lost: { claim, tested: true, failure }, bench: failure ? allFollowed(benchAt(failure.at)) : bench }
    }
    case 'answer': {
      if (challenge.result === 'solved') return state
      const next = change({ answer: action.value, result: null })
      const { kind, at } = challenge.current
      return { ...next, bench: benchAt(kind === 'rescue' ? { ...at, start: action.value } : at) }
    }
    case 'check': {
      const { current, answer, result } = challenge
      if (result === 'solved') return state
      if (current.kind === 'rescue') {
        const saved = rescues(current.at.spec, answer)
        return { ...change({ result: saved ? 'solved' : 'lost' }), bench: allFollowed(benchAt({ ...current.at, start: answer }), RESCUE_LINES) }
      }
      const right = Math.abs(answer - current.answer) < 1e-9
      return { ...change({ result: right ? 'solved' : answer > current.answer ? 'too-high' : 'too-low' }), bench: right ? followed(bench) : bench }
    }
    case 'newNumbers':
      return withJob(state, challenge.index, challenge.seed + 1)
    case 'nextChallenge':
      if (challenge.result !== 'solved') return state
      return challenge.index + 1 < CHALLENGES.length ? withJob(state, challenge.index + 1, challenge.seed) : { ...state, finished: true, bench: { ...benchAt(OPENING), rounds: OPENING_LINES } }
    case 'ending':
      return state.finished ? { ...state, ending: action.step, bench: action.step === 'found' ? benchAt(WHY) : { ...benchAt(OPENING), rounds: OPENING_LINES } } : state
    case 'restart':
      return startNewton()
  }
}

/** A followed line counts towards the goals of its step. */
function follow(state: NewtonState): NewtonState {
  const bench = followed(state.bench)
  const { stage, readings } = state
  if (stage === WONDER && bench.rounds > OPENING_LINES) return state
  if (stage === EXPLORE) return { ...state, bench, met: state.met.map((done, i) => done || EXPLORE_GOALS[i]!(bench)) }
  if (stage === MEASURE && bench.rounds > state.bench.rounds) {
    const line: Start = { spec: bench.spec, start: guessOf(state.bench) }
    return { ...state, bench, readings: readings.some((old) => sameStart(old, line)) ? readings : [...readings, line] }
  }
  return { ...state, bench }
}

const atReason = (state: NewtonState, step: number): NewtonState => {
  const reason = Math.min(LAST_REASON, Math.max(0, step))
  const at = { [GAP_REASON]: OPENING, [LOST_REASON]: { spec: LOOPING, start: 2 } }[reason] ?? WHY
  return { ...state, reason, zoom: 1, lost: { claim: null, tested: false, failure: null }, bench: benchAt(at) }
}

function enterStage(state: NewtonState, stage: number): NewtonState {
  const entered: NewtonState = { ...state, stage, furthest: Math.max(state.furthest, stage), finished: false, ending: 'solved' }
  switch (stage) {
    case WONDER:
      return { ...entered, bench: { ...benchAt(OPENING), rounds: state.hunch ? OPENING_LINES : 0 } }
    case EXPLORE:
      return { ...entered, bench: benchAt(OPENING) }
    case PREDICT:
    case MEASURE:
      return { ...entered, bench: benchAt(FIRST_LINE) }
    case DISCOVER:
      return { ...entered, bench: benchAt(WHY) }
    case EXPLAIN:
      return atReason(entered, 0)
    default:
      return withJob(entered, 0, state.challenge.seed)
  }
}
