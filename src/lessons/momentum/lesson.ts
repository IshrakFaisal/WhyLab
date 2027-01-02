import { parseFormula } from '../../engine/expression-parser/parse'
import { collide, type Crash } from '../../engine/mechanics/collision'
import { type Dial, OPENING } from '../../simulations/momentum/crashes'
import { findChange, ignoresSpeed, isPlainMomentum, TOTAL_VARIABLES, type TotalFailure } from '../../simulations/momentum/totals'
import type { EndingStep } from '../ending/ending'
import { DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, makeChallenge } from './challenges'

export const LAST_REASON = 4
/** Steps of the explanation with a slider of their own. */
export const ENERGY_REASON = 3
export const FRICTION_REASON = 4

/** The two crashes students predict, then run. */
export const HEAVY: Crash = { m1: 1, m2: 2, v1: 3, v2: 0, e: 0 }
export const HEAD_ON: Crash = { m1: 1, m2: 1, v1: 3, v2: -3, e: 0 }
/** The crash the explanation follows. */
export const WHY: Crash = { m1: 1, m2: 2, v1: 3, v2: 0, e: 0.5 }

export type Hunch = 'same' | 'half' | 'quarter'
export type HeadOn = 'stop' | 'right' | 'apart'
const MAX_READINGS = 8

export interface MomentumState {
  stage: number
  furthest: number
  hunch: Hunch | null
  crash: Crash
  phase: 'ready' | 'moving' | 'done'
  /** Goals reached while exploring. */
  met: readonly boolean[]
  prediction: { pair: number; headOn: HeadOn | null; saved: boolean }
  /** Crashes run while measuring, oldest first. */
  readings: readonly Crash[]
  source: string
  verdict: { failure: TotalFailure | null; trivial: boolean } | null
  /** Set once a total survives every test. `plain` is false for something built from it, such as half of it. */
  found: { plain: boolean } | null
  reason: number
  friction: number
  challenge: { index: number; seed: number; current: Challenge; answer: number; result: 'solved' | 'too-high' | 'too-low' | null }
  finished: boolean
  ending: EndingStep
}

export type MomentumAction =
  | { type: 'go'; stage: number }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'dial'; key: Dial; value: number }
  | { type: 'load'; crash: Crash }
  | { type: 'launch' }
  | { type: 'settle' }
  | { type: 'predict'; pair?: number; headOn?: HeadOn }
  | { type: 'savePrediction' }
  | { type: 'write'; source: string }
  | { type: 'testTotal' }
  | { type: 'reason'; step: number }
  | { type: 'friction'; value: number }
  | { type: 'answer'; value: number }
  | { type: 'check' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const nearly = (a: number, b: number) => Math.abs(a - b) < 1e-9
const sameCrash = (a: Crash, b: Crash) => a.m1 === b.m1 && a.m2 === b.m2 && a.v1 === b.v1 && a.v2 === b.v2 && a.e === b.e

/** What students try to make happen, in the order of the goals on the page. */
export const EXPLORE_GOALS: readonly ((crash: Crash) => boolean)[] = [
  (crash) => nearly(collide(crash).v1, 0),
  (crash) => collide(crash).v1 < -1e-9,
  (crash) => collide(crash).v2 > crash.v1 + 1e-9,
]

/** Kinds of crash the table needs before a pattern shows. */
export const MEASURE_GOALS: readonly ((crash: Crash) => boolean)[] = [
  (crash) => sameCrash(crash, HEAVY),
  (crash) => sameCrash(crash, HEAD_ON),
  ({ e, m1, m2 }) => e > 0 && m1 !== m2,
]

const challengeAt = (index: number, seed: number): MomentumState['challenge'] => ({ index, seed, current: makeChallenge(CHALLENGES[index]!, seed), answer: 0, result: null })

/** The crash on the track during a job, with the student's own figure in it where that changes the crash. */
export function jobCrash({ current: { kind, crash }, answer }: MomentumState['challenge']): Crash {
  return kind === 'stop' ? { ...crash, v2: answer ? -answer : 0 } : crash
}

export const startMomentum = (): MomentumState => ({
  stage: WONDER,
  furthest: WONDER,
  hunch: null,
  crash: OPENING,
  phase: 'ready',
  met: EXPLORE_GOALS.map(() => false),
  prediction: { pair: 0, headOn: null, saved: false },
  readings: [],
  source: 'v1 + v2',
  verdict: null,
  found: null,
  reason: 0,
  friction: 0.2,
  challenge: challengeAt(0, 0),
  finished: false,
  ending: 'solved',
})

export const measured = ({ readings }: MomentumState) => MEASURE_GOALS.map((goal) => readings.some(goal))

export function canContinue(state: MomentumState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.hunch !== null && state.phase === 'done'
    case EXPLORE:
      return state.met.every(Boolean)
    case PREDICT:
      return state.prediction.saved
    case MEASURE:
      return measured(state).every(Boolean)
    case DISCOVER:
      return state.found !== null
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

export const readTotal = (source: string) => parseFormula(source, TOTAL_VARIABLES, { target: 'Total', example: 'v1 + v2' })

export function momentumReducer(state: MomentumState, action: MomentumAction): MomentumState {
  const { challenge } = state
  const change = (changes: Partial<MomentumState['challenge']>): MomentumState => ({ ...state, challenge: { ...challenge, ...changes } })
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'hunch':
      return state.hunch ? state : { ...state, hunch: action.hunch, phase: 'moving' }
    case 'dial':
      return state.phase === 'moving' ? state : { ...state, crash: { ...state.crash, [action.key]: action.value }, phase: 'ready' }
    case 'load':
      return state.phase === 'moving' ? state : { ...state, crash: action.crash, phase: 'ready' }
    case 'launch':
      return { ...state, phase: 'moving' }
    case 'settle':
      return state.phase === 'moving' ? settle({ ...state, phase: 'done' }) : state
    case 'predict': {
      if (state.prediction.saved) return state
      const { type: _, ...changes } = action
      return { ...state, prediction: { ...state.prediction, ...changes } }
    }
    case 'savePrediction':
      return state.prediction.headOn ? { ...state, prediction: { ...state.prediction, saved: true } } : state
    case 'write':
      return state.found ? state : { ...state, source: action.source, verdict: null }
    case 'testTotal': {
      const parsed = readTotal(state.source)
      if (!parsed.ok || state.found) return state
      if (ignoresSpeed(parsed.node)) return { ...state, verdict: { failure: null, trivial: true } }
      const failure = findChange(parsed.node)
      if (failure) return { ...state, verdict: { failure, trivial: false }, crash: failure.crash, phase: 'moving' }
      return { ...state, verdict: { failure: null, trivial: false }, found: { plain: isPlainMomentum(parsed.node) }, crash: WHY, phase: 'done' }
    }
    case 'reason':
      return atReason(state, action.step)
    case 'friction':
      return state.phase === 'moving' ? state : { ...state, friction: action.value, phase: 'ready' }
    case 'answer':
      return challenge.result === 'solved' || state.phase === 'moving' ? state : { ...change({ answer: action.value, result: null }), phase: 'ready' }
    case 'check': {
      const { current, answer, result } = challenge
      if (result === 'solved' || state.phase === 'moving') return state
      return { ...change({ result: nearly(answer, current.answer) ? 'solved' : answer > current.answer ? 'too-high' : 'too-low' }), phase: 'moving' }
    }
    case 'newNumbers':
      return { ...state, challenge: challengeAt(challenge.index, challenge.seed + 1), phase: 'ready' }
    case 'nextChallenge':
      if (challenge.result !== 'solved') return state
      return challenge.index + 1 < CHALLENGES.length
        ? { ...state, challenge: challengeAt(challenge.index + 1, challenge.seed), phase: 'ready' }
        : { ...state, finished: true, crash: OPENING, phase: 'done' }
    case 'ending':
      return state.finished ? { ...state, ending: action.step, crash: action.step === 'found' ? WHY : OPENING, phase: 'done' } : state
    case 'restart':
      return startMomentum()
  }
}

/** A finished crash counts towards the goals of its step. */
function settle(state: MomentumState): MomentumState {
  const { stage, crash, readings } = state
  if (stage === EXPLORE) return { ...state, met: state.met.map((done, i) => done || EXPLORE_GOALS[i]!(crash)) }
  if (stage === MEASURE && !readings.some((old) => sameCrash(old, crash))) return { ...state, readings: [...readings, crash].slice(-MAX_READINGS) }
  return state
}

const atReason = (state: MomentumState, step: number): MomentumState => {
  const reason = Math.min(LAST_REASON, Math.max(0, step))
  return { ...state, reason, crash: WHY, friction: 0.2, phase: reason === FRICTION_REASON ? 'ready' : 'done' }
}

function enterStage(state: MomentumState, stage: number): MomentumState {
  const entered: MomentumState = { ...state, stage, furthest: Math.max(state.furthest, stage), finished: false, ending: 'solved', phase: 'ready' }
  switch (stage) {
    case WONDER:
      return { ...entered, crash: OPENING, phase: state.hunch ? 'done' : 'ready' }
    case EXPLORE:
      return { ...entered, crash: { ...OPENING, e: 0.5 } }
    case PREDICT:
    case MEASURE:
      return { ...entered, crash: HEAVY }
    case DISCOVER:
      return { ...entered, crash: state.found ? WHY : OPENING, phase: 'done' }
    case EXPLAIN:
      return atReason(entered, 0)
    default:
      return { ...entered, challenge: challengeAt(0, state.challenge.seed) }
  }
}
