import type { EndingStep } from '../ending/ending'
import type { Steady } from '../../simulations/norton/box'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import type { Unlocked } from '../thevenin/lesson'
import { type BoxSettings, connected, hasReading, type Reading, takeReading } from '../thevenin/readings'
import { type Challenge, CHALLENGES, checkFuse, checkReplace, checkShare, makeChallenge, type Outcome } from './challenges'
import { addReading, misses } from './readings'

export const LAST_REASON = 4
/** Steps of the explanation with their own view of the bench. */
export const [SHORTED, BALANCE, SOURCES_OFF, THREE_BOXES, SUNLIGHT] = [0, 1, 2, 3, 4] as const

/** A load of 0 Ω: plain wire across the terminals. */
export const WIRE = 0
/** The load that gets half of what the wire gets. */
export const HALVING_LOAD = 4
/** The load students predict and then measure, in ohms. */
export const PREDICTED_LOAD = 8
export const READINGS_NEEDED = 5
export const LOADS_TO_TRY = 4

/** How much current the wire will carry: what already flows, what really flows, or no limit. */
export type Hunch = 'same' | 'more' | 'endless'

export interface NortonState {
  stage: number
  furthest: number
  bench: BoxSettings
  hunch: Hunch | null
  /** The wire has been connected. */
  joined: boolean
  explored: { loads: number[]; halved: boolean }
  prediction: { amps: number; locked: boolean }
  readings: Reading[]
  build: Steady
  /** The student's box matches every reading. */
  matched: boolean
  reason: number
  challenge: { index: number; seed: number; current: Challenge; guess: number; result: Outcome | null }
  finished: boolean
  /** Step within the ending. */
  ending: EndingStep
}

export type NortonAction =
  | { type: 'go'; stage: number }
  | { type: 'bench'; changes: Partial<BoxSettings> }
  | { type: 'build'; changes: Partial<Steady> }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'join' }
  | { type: 'predict'; amps: number }
  | { type: 'lockPrediction' }
  | { type: 'record' }
  | { type: 'reason'; step: number }
  | { type: 'guess'; amps: number }
  | { type: 'checkGuess' }
  | { type: 'retry' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const START: Record<number, BoxSettings> = {
  [WONDER]: { load: WIRE, closed: false },
  [EXPLORE]: { load: WIRE, closed: true },
  [PREDICT]: { load: PREDICTED_LOAD, closed: false },
  [MEASURE]: { load: PREDICTED_LOAD, closed: false },
}
const benchFor = (stage: number): BoxSettings => START[stage] ?? { load: HALVING_LOAD, closed: true }

/** Wrong on purpose, in both parts. */
export const FIRST_BUILD: Steady = { amps: 2, coil: 9 }
/** What matches the lesson's box. */
export const MATCH: Steady = { amps: 3, coil: 4 }

export function startNorton(): NortonState {
  return {
    stage: WONDER,
    furthest: WONDER,
    bench: benchFor(WONDER),
    hunch: null,
    joined: false,
    explored: { loads: [], halved: false },
    prediction: { amps: 0, locked: false },
    readings: [],
    build: FIRST_BUILD,
    matched: false,
    reason: SHORTED,
    challenge: { index: 0, seed: 0, current: makeChallenge('fuse', 0), guess: 0, result: null },
    finished: false,
    ending: 'solved',
  }
}

export const predictedMeasured = ({ readings }: NortonState) => hasReading(readings, PREDICTED_LOAD)
export const measuredWire = ({ readings }: NortonState) => hasReading(readings, WIRE)
export const hasEnoughReadings = (state: NortonState) => predictedMeasured(state) && measuredWire(state) && state.readings.length >= READINGS_NEEDED

const LOCKED: Unlocked = { load: false, closed: false, build: false }
const LOAD_ONLY: Unlocked = { load: true, closed: true, build: false }

/** What the student may touch on the bench. */
export function unlockedIn(state: NortonState): Unlocked {
  if (state.ending === 'found') return { ...LOCKED, load: true }
  switch (state.stage) {
    case WONDER:
    case PREDICT:
      return LOCKED
    case MEASURE:
      return predictedMeasured(state) ? LOAD_ONLY : { ...LOCKED, closed: true }
    case DISCOVER:
      return { ...LOAD_ONLY, build: !state.matched }
    case EXPLAIN:
      return state.reason === SHORTED || state.reason === SOURCES_OFF ? LOCKED : LOAD_ONLY
    case APPLY: {
      const { current, result } = state.challenge
      if (state.finished) return { ...LOCKED, closed: true }
      if (result !== null || current.kind === 'fuse') return LOCKED
      return { closed: true, load: current.kind === 'share', build: current.kind === 'replace' }
    }
    default:
      return LOAD_ONLY
  }
}

export function canContinue(state: NortonState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.joined
    case EXPLORE:
      return state.explored.loads.length >= LOADS_TO_TRY && state.explored.halved
    case PREDICT:
      return state.prediction.locked
    case MEASURE:
      return hasEnoughReadings(state)
    case DISCOVER:
      return state.matched
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

const benchForReason = (reason: number): BoxSettings => ({ load: reason === SHORTED ? WIRE : HALVING_LOAD, closed: reason !== SOURCES_OFF })

export function nortonReducer(state: NortonState, action: NortonAction): NortonState {
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'bench':
      return changeBench(state, action.changes)
    case 'build': {
      if (!unlockedIn(state).build) return state
      const build = { ...state.build, ...action.changes }
      return { ...state, build, matched: state.stage === DISCOVER ? misses(build, state.readings).length === 0 : state.matched }
    }
    case 'hunch':
      return state.joined ? state : { ...state, hunch: action.hunch }
    case 'join':
      return state.hunch ? { ...state, joined: true, bench: { ...state.bench, closed: true } } : state
    case 'predict':
      return state.prediction.locked ? state : { ...state, prediction: { amps: action.amps, locked: false } }
    case 'lockPrediction':
      return state.prediction.amps > 0 ? { ...state, prediction: { ...state.prediction, locked: true } } : state
    case 'record':
      return { ...state, readings: addReading(state.readings, takeReading(connected(state.bench))) }
    case 'reason': {
      const reason = Math.min(LAST_REASON, Math.max(0, action.step))
      return { ...state, reason, bench: benchForReason(reason) }
    }
    case 'guess':
      return state.challenge.result === 'solved' ? state : { ...state, challenge: { ...state.challenge, guess: action.amps, result: null } }
    case 'checkGuess': {
      const { current, guess } = state.challenge
      if (current.kind !== 'fuse') return state
      const result = checkFuse(current, guess)
      // Joining the terminals shows the student that the supply agrees.
      return { ...state, bench: { ...state.bench, closed: result === 'solved' }, challenge: { ...state.challenge, result } }
    }
    case 'retry':
      return { ...state, bench: { ...state.bench, closed: false }, challenge: { ...state.challenge, result: null } }
    case 'newNumbers':
      return setChallenge(state, state.challenge.index, state.challenge.seed + 1)
    case 'nextChallenge': {
      if (state.challenge.result !== 'solved') return state
      const next = state.challenge.index + 1
      // Finishing returns to the unplugged box, beside its two stand-ins.
      return next < CHALLENGES.length
        ? setChallenge(state, next, state.challenge.seed)
        : { ...state, finished: true, build: MATCH, bench: benchFor(WONDER) }
    }
    case 'ending':
      if (!state.finished) return state
      // Once the law has its name, the circuit runs so the student can play with it.
      return { ...state, ending: action.step, bench: action.step === 'found' ? { load: 4, closed: true } : state.bench }
    case 'restart':
      return startNorton()
  }
}

const SAMPLES = [WIRE, 2, HALVING_LOAD, PREDICTED_LOAD, 20]

function enterStage(state: NortonState, stage: number): NortonState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), bench: benchFor(stage), finished: false, ending: 'solved' as const }
  switch (stage) {
    case WONDER:
      return { ...entered, bench: { load: WIRE, closed: state.joined } }
    case DISCOVER: {
      // A student who skipped ahead gets readings taken from the same model.
      const readings = hasEnoughReadings(state) ? state.readings : SAMPLES.map(takeReading).reduce(addReading, state.readings)
      return { ...entered, readings, build: state.matched ? MATCH : FIRST_BUILD }
    }
    case EXPLAIN:
      return { ...entered, build: MATCH, reason: SHORTED, bench: benchForReason(SHORTED) }
    case APPLY:
      return setChallenge(entered, 0, state.challenge.seed)
    default:
      return entered
  }
}

function setChallenge(state: NortonState, index: number, seed: number): NortonState {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  const load = current.kind === 'fuse' ? WIRE : current.kind === 'share' ? (current.answer === 10 ? 12 : 10) : HALVING_LOAD
  const build = current.kind === 'replace' ? { amps: 0, coil: 5 } : state.build
  return { ...state, build, bench: { load, closed: false }, challenge: { index, seed, current, guess: 0, result: null } }
}

function changeBench(state: NortonState, changes: Partial<BoxSettings>): NortonState {
  const unlocked = unlockedIn(state)
  const old = state.bench
  const bench: BoxSettings = {
    load: unlocked.load ? (changes.load ?? old.load) : old.load,
    closed: unlocked.closed ? (changes.closed ?? old.closed) : old.closed,
  }
  const next = { ...state, bench }

  if (state.stage === EXPLORE) {
    const { loads, halved } = state.explored
    const tried = bench.closed && bench.load !== WIRE && !loads.includes(bench.load)
    return { ...next, explored: { loads: tried ? [...loads, bench.load] : loads, halved: halved || (bench.closed && bench.load === HALVING_LOAD) } }
  }
  const { current } = state.challenge
  if (state.stage === APPLY && !state.finished && current.kind !== 'fuse' && bench.closed && !old.closed) {
    const result = current.kind === 'replace' ? checkReplace(current, state.build) : checkShare(current, bench.load)
    return { ...next, challenge: { ...state.challenge, result } }
  }
  return next
}
