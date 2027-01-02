import type { EndingStep } from '../ending/ending'
import { fitTwo, HOT_BOX, readHotNetwork } from '../../simulations/thevenin/box'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, checkForetell, checkLoad, checkReplace, makeChallenge, type Outcome } from './challenges'
import { addReading, type BoxSettings, type Build, connected, hasReading, misses, type Reading, takeReading } from './readings'

export const LAST_REASON = 4
/** Steps of the explanation with their own view of the bench. */
export const [OPENED, UNLOADED, BALANCE, BATTERY_OUT, TUNGSTEN] = [0, 1, 2, 3, 4] as const

export const WONDER_LOAD = 8
/** The load students predict and then measure, in ohms. */
export const PREDICTED_LOAD = 4
export const READINGS_NEEDED = 5
export const LOADS_TO_TRY = 4

export type Hunch = 'a' | 'b' | 'same'
/** Which readings of the tungsten box a stand-in is built from. */
export type Fit = 'light' | 'heavy'

export interface TheveninState {
  stage: number
  furthest: number
  bench: BoxSettings
  hunch: Hunch | null
  /** Both boxes have been connected to the same load. */
  compared: boolean
  explored: { loads: number[]; highest: boolean }
  prediction: { volts: number; locked: boolean }
  readings: Reading[]
  build: Build
  /** The student's box matches every reading. */
  matched: boolean
  reason: number
  fit: Fit
  challenge: { index: number; seed: number; current: Challenge; guess: number; result: Outcome | null }
  finished: boolean
  /** Step within the ending. */
  ending: EndingStep
}

export type TheveninAction =
  | { type: 'go'; stage: number }
  | { type: 'bench'; changes: Partial<BoxSettings> }
  | { type: 'build'; changes: Partial<Build> }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'compare' }
  | { type: 'predict'; volts: number }
  | { type: 'lockPrediction' }
  | { type: 'record' }
  | { type: 'reason'; step: number }
  | { type: 'fit'; fit: Fit }
  | { type: 'guess'; volts: number }
  | { type: 'checkGuess' }
  | { type: 'retry' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const START: Record<number, BoxSettings> = {
  [WONDER]: { load: WONDER_LOAD, closed: false },
  [EXPLORE]: { load: WONDER_LOAD, closed: true },
  [PREDICT]: { load: PREDICTED_LOAD, closed: false },
  [MEASURE]: { load: PREDICTED_LOAD, closed: false },
}
const benchFor = (stage: number): BoxSettings => START[stage] ?? { load: PREDICTED_LOAD, closed: true }

/** Wrong on purpose, in both parts. */
export const FIRST_BUILD: Build = { cells: 5, coil: 8 }
/** What matches the lesson's boxes. */
export const MATCH: Build = { cells: 8, coil: 4 }

export function startThevenin(): TheveninState {
  return {
    stage: WONDER,
    furthest: WONDER,
    bench: benchFor(WONDER),
    hunch: null,
    compared: false,
    explored: { loads: [], highest: false },
    prediction: { volts: 0, locked: false },
    readings: [],
    build: FIRST_BUILD,
    matched: false,
    reason: 0,
    fit: 'light',
    challenge: { index: 0, seed: 0, current: makeChallenge('foretell', 0), guess: 0, result: null },
    finished: false,
    ending: 'solved',
  }
}

export const predictedMeasured = ({ readings }: TheveninState) => hasReading(readings, PREDICTED_LOAD)
export const measuredOpen = ({ readings }: TheveninState) => hasReading(readings, null)
export const hasEnoughReadings = (state: TheveninState) =>
  predictedMeasured(state) && measuredOpen(state) && state.readings.length >= READINGS_NEEDED

export interface Unlocked {
  load: boolean
  closed: boolean
  build: boolean
}
const LOCKED: Unlocked = { load: false, closed: false, build: false }
const LOAD_ONLY: Unlocked = { load: true, closed: true, build: false }

/** What the student may touch on the bench. */
export function unlockedIn(state: TheveninState): Unlocked {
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
      return state.reason === UNLOADED || state.reason === BATTERY_OUT ? LOCKED : LOAD_ONLY
    case APPLY: {
      const { current, result } = state.challenge
      if (result !== null || state.finished || current.kind === 'foretell') return LOCKED
      return { closed: true, load: current.kind === 'load', build: current.kind === 'replace' }
    }
    default:
      return LOAD_ONLY
  }
}

export function canContinue(state: TheveninState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.compared
    case EXPLORE:
      return state.explored.loads.length >= LOADS_TO_TRY && state.explored.highest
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

/** A straight-line stand-in for the tungsten box, built from two of its own readings. */
export function fittedStandIn(fit: Fit) {
  const [a, b] = fit === 'light' ? [null, 20] : [2, 1]
  return fitTwo(readHotNetwork(HOT_BOX, a), readHotNetwork(HOT_BOX, b))
}

export function theveninReducer(state: TheveninState, action: TheveninAction): TheveninState {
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
      return state.compared ? state : { ...state, hunch: action.hunch }
    case 'compare':
      return state.hunch ? { ...state, compared: true, bench: { ...state.bench, closed: true } } : state
    case 'predict':
      return state.prediction.locked ? state : { ...state, prediction: { volts: action.volts, locked: false } }
    case 'lockPrediction':
      return state.prediction.volts > 0 ? { ...state, prediction: { ...state.prediction, locked: true } } : state
    case 'record':
      return { ...state, readings: addReading(state.readings, takeReading(connected(state.bench))) }
    case 'reason': {
      const reason = Math.min(LAST_REASON, Math.max(0, action.step))
      const closed = reason !== UNLOADED && reason !== BATTERY_OUT
      return { ...state, reason, fit: 'light', bench: { load: PREDICTED_LOAD, closed } }
    }
    case 'fit':
      return { ...state, fit: action.fit }
    case 'guess':
      return state.challenge.result === 'solved' ? state : { ...state, challenge: { ...state.challenge, guess: action.volts, result: null } }
    case 'checkGuess': {
      const { current, guess } = state.challenge
      if (current.kind !== 'foretell') return state
      const result = checkForetell(current, guess)
      // Connecting the load shows the student that the box agrees.
      return { ...state, bench: { ...state.bench, closed: result === 'solved' }, challenge: { ...state.challenge, result } }
    }
    case 'retry':
      return { ...state, bench: { ...state.bench, closed: false }, challenge: { ...state.challenge, result: null } }
    case 'newNumbers':
      return setChallenge(state, state.challenge.index, state.challenge.seed + 1)
    case 'nextChallenge': {
      if (state.challenge.result !== 'solved') return state
      const next = state.challenge.index + 1
      // Finishing returns to the two boxes, with nothing connected.
      return next < CHALLENGES.length
        ? setChallenge(state, next, state.challenge.seed)
        : { ...state, finished: true, build: MATCH, bench: benchFor(WONDER) }
    }
    case 'ending':
      if (!state.finished) return state
      // Once the law has its name, the circuit runs so the student can play with it.
      return { ...state, ending: action.step, bench: action.step === 'found' ? { load: 8, closed: true } : state.bench }
    case 'restart':
      return startThevenin()
  }
}

const SAMPLES = [null, 20, 8, PREDICTED_LOAD, 2]

function enterStage(state: TheveninState, stage: number): TheveninState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), bench: benchFor(stage), finished: false, ending: 'solved' as const }
  switch (stage) {
    case DISCOVER: {
      // A student who skipped ahead gets readings taken from the same model.
      const readings = hasEnoughReadings(state) ? state.readings : SAMPLES.map(takeReading).reduce(addReading, state.readings)
      return { ...entered, readings, build: state.matched ? MATCH : FIRST_BUILD }
    }
    case EXPLAIN:
      return { ...entered, build: MATCH, reason: 0, fit: 'light' }
    case APPLY:
      return setChallenge(entered, 0, state.challenge.seed)
    default:
      return entered
  }
}

function setChallenge(state: TheveninState, index: number, seed: number): TheveninState {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  const load = current.kind === 'foretell' ? current.load : current.kind === 'load' ? (current.answer === 10 ? 12 : 10) : PREDICTED_LOAD
  const build = current.kind === 'replace' ? { cells: 1, coil: 5 } : state.build
  return { ...state, build, bench: { load, closed: false }, challenge: { index, seed, current, guess: 0, result: null } }
}

function changeBench(state: TheveninState, changes: Partial<BoxSettings>): TheveninState {
  const unlocked = unlockedIn(state)
  const old = state.bench
  const bench: BoxSettings = {
    load: unlocked.load ? (changes.load ?? old.load) : old.load,
    closed: unlocked.closed ? (changes.closed ?? old.closed) : old.closed,
  }
  const next = { ...state, bench }

  if (state.stage === EXPLORE) {
    const { loads, highest } = state.explored
    const tried = bench.closed && bench.load !== WONDER_LOAD && !loads.includes(bench.load)
    return { ...next, explored: { loads: tried ? [...loads, bench.load] : loads, highest: highest || !bench.closed } }
  }
  const { current } = state.challenge
  if (state.stage === APPLY && !state.finished && current.kind !== 'foretell' && bench.closed && !old.closed) {
    const result = current.kind === 'replace' ? checkReplace(current, state.build) : checkLoad(current, bench.load)
    return { ...next, challenge: { ...state.challenge, result } }
  }
  return next
}
