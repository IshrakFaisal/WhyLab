import type { EndingStep } from '../ending/ending'
import { type LoopSettings, readLoop, type Three } from '../../simulations/kvl/loop'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, checkLoop, checkMissing, makeChallenge, type Outcome } from './challenges'
import { addReading, firstImbalance, type Reading, type Signs, takeReading } from './readings'

export const LAST_REASON = 4
/** Step of the explanation that puts a changing magnetic field through the loop. */
export const MAGNET_REASON = 4

/** The coils students predict and then measure, in cm. */
export const PREDICTED: Three<number> = [1, 2, 3]
export const READINGS_NEEDED = 4

export type Hunch = 'none' | 'share' | 'all'

export interface KvlState {
  stage: number
  furthest: number
  bench: LoopSettings
  hunch: Hunch | null
  /** The voltmeter is connected across the open switch. */
  probed: boolean
  explored: { moved: boolean; half: boolean }
  prediction: { volts: Three<number>; locked: boolean }
  readings: Reading[]
  signs: Signs
  /** The signs bring every reading back to its starting level. */
  balanced: boolean
  reason: number
  /** How fast the magnetic flux through the ring changes, in Wb/s. */
  fluxRate: number
  challenge: { index: number; seed: number; current: Challenge; guess: number; result: Outcome | null }
  finished: boolean
  /** Step within the ending. */
  ending: EndingStep
}

export type KvlAction =
  | { type: 'go'; stage: number }
  | { type: 'bench'; changes: Partial<LoopSettings> }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'probe' }
  | { type: 'predict'; coil: number; volts: number }
  | { type: 'lockPrediction' }
  | { type: 'record' }
  | { type: 'sign'; part: number; sign: 1 | -1 }
  | { type: 'turnRound' }
  | { type: 'reason'; step: number }
  | { type: 'flux'; rate: number }
  | { type: 'guess'; volts: number }
  | { type: 'checkGuess' }
  | { type: 'retry' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const START: Record<number, Partial<LoopSettings>> = {
  [WONDER]: { coils: [4, 4, 4], closed: false },
  [EXPLORE]: { coils: [4, 4, 4], closed: false },
  [PREDICT]: { closed: false },
  [MEASURE]: { closed: false },
}

const benchFor = (stage: number): LoopSettings => ({ cells: 8, coils: PREDICTED, closed: true, ...START[stage] })

export function startKvl(): KvlState {
  return {
    stage: WONDER,
    furthest: WONDER,
    bench: benchFor(WONDER),
    hunch: null,
    probed: false,
    explored: { moved: false, half: false },
    prediction: { volts: [0, 0, 0], locked: false },
    readings: [],
    signs: [0, 0, 0, 0],
    balanced: false,
    reason: 0,
    fluxRate: 0,
    challenge: { index: 0, seed: 0, current: makeChallenge('missing', 0), guess: 0, result: null },
    finished: false,
    ending: 'solved',
  }
}

export const predictedMeasured = ({ readings }: KvlState) =>
  readings.some((r) => r.supply === 12 && r.coils.every((cm, i) => cm === PREDICTED[i]))

/** At least one reading with a different battery, so students see the total follow it. */
export const triedOtherBattery = ({ readings }: KvlState) => new Set(readings.map((r) => r.supply)).size > 1

export const hasEnoughReadings = (state: KvlState) =>
  predictedMeasured(state) && state.readings.length >= READINGS_NEEDED && triedOtherBattery(state)

export interface Unlocked {
  cells: boolean
  coils: Three<boolean>
  closed: boolean
}
const LOCKED: Unlocked = { cells: false, coils: [false, false, false], closed: false }
export const UNLOCKED: Unlocked = { cells: true, coils: [true, true, true], closed: true }

/** What the student may touch on the bench. */
export function unlockedIn(state: KvlState): Unlocked {
  if (state.ending === 'found') return { ...UNLOCKED, closed: false }
  switch (state.stage) {
    case WONDER:
    case PREDICT:
      return LOCKED
    case MEASURE:
      return predictedMeasured(state) ? UNLOCKED : { ...LOCKED, closed: true }
    case APPLY: {
      const { current, result } = state.challenge
      if (result !== null || state.finished || current.kind === 'missing') return LOCKED
      return current.kind === 'tap' ? { cells: false, coils: [false, false, true], closed: true } : UNLOCKED
    }
    default:
      return UNLOCKED
  }
}

export const canLock = ({ prediction }: KvlState) => prediction.volts.every((volts) => volts > 0)

export function canContinue(state: KvlState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.probed
    case EXPLORE:
      return state.explored.moved && state.explored.half
    case PREDICT:
      return state.prediction.locked
    case MEASURE:
      return hasEnoughReadings(state)
    case DISCOVER:
      return state.balanced
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

export function kvlReducer(state: KvlState, action: KvlAction): KvlState {
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'bench':
      return changeBench(state, action.changes)
    case 'hunch':
      return state.probed ? state : { ...state, hunch: action.hunch }
    case 'probe':
      return state.hunch ? { ...state, probed: true } : state
    case 'predict': {
      if (state.prediction.locked) return state
      const [a, b, c] = state.prediction.volts.map((volts, i) => (i === action.coil ? action.volts : volts)) as [number, number, number]
      return { ...state, prediction: { volts: [a, b, c], locked: false } }
    }
    case 'lockPrediction':
      return canLock(state) ? { ...state, prediction: { ...state.prediction, locked: true } } : state
    case 'record':
      return readLoop(state.bench).current > 0 ? { ...state, readings: addReading(state.readings, takeReading(state.bench)) } : state
    case 'sign': {
      if (state.balanced) return state
      const signs = state.signs.map((sign, i) => (i === action.part ? action.sign : sign)) as unknown as Signs
      return { ...state, signs, balanced: signs.every((sign) => sign !== 0) && firstImbalance(signs, state.readings) === null }
    }
    case 'turnRound':
      return state.balanced ? { ...state, signs: state.signs.map((sign) => -sign) as unknown as Signs } : state
    case 'reason':
      return { ...state, reason: Math.min(LAST_REASON, Math.max(0, action.step)), fluxRate: 0 }
    case 'flux':
      return { ...state, fluxRate: action.rate }
    case 'guess':
      return state.challenge.result === 'solved' ? state : { ...state, challenge: { ...state.challenge, guess: action.volts, result: null } }
    case 'checkGuess': {
      const { current, guess } = state.challenge
      return current.kind === 'missing' ? { ...state, challenge: { ...state.challenge, result: checkMissing(current, guess) } } : state
    }
    case 'retry':
      return { ...state, bench: { ...state.bench, closed: false }, challenge: { ...state.challenge, result: null } }
    case 'newNumbers':
      return setChallenge(state, state.challenge.index, state.challenge.seed + 1)
    case 'nextChallenge': {
      if (state.challenge.result !== 'solved') return state
      const next = state.challenge.index + 1
      // Finishing returns to the opening circuit, with its switch still open.
      return next < CHALLENGES.length
        ? setChallenge(state, next, state.challenge.seed)
        : { ...state, finished: true, bench: benchFor(WONDER) }
    }
    case 'ending':
      if (!state.finished) return state
      // Once the law has its name, the circuit runs so the student can play with it.
      return { ...state, ending: action.step, bench: action.step === 'found' ? { cells: 8, coils: [1, 2, 3], closed: true } : state.bench }
    case 'restart':
      return startKvl()
  }
}

function enterStage(state: KvlState, stage: number): KvlState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), bench: benchFor(stage), finished: false, ending: 'solved' as const }
  switch (stage) {
    case DISCOVER:
      // A student who skipped ahead gets readings taken from the same model.
      return hasEnoughReadings(state) ? entered : { ...entered, readings: SAMPLES.map(takeReading).reduce(addReading, state.readings) }
    case EXPLAIN:
      return { ...entered, reason: 0, fluxRate: 0 }
    case APPLY:
      return setChallenge(entered, 0, state.challenge.seed)
    default:
      return entered
  }
}

const SAMPLES: LoopSettings[] = [
  { cells: 8, coils: PREDICTED, closed: true },
  { cells: 8, coils: [4, 4, 4], closed: true },
  { cells: 6, coils: [2, 3, 4], closed: true },
  { cells: 4, coils: [1, 1, 2], closed: true },
]

function setChallenge(state: KvlState, index: number, seed: number): KvlState {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  const coils: Three<number> = current.kind === 'tap' ? [...current.fixed, 10] : [5, 5, 5]
  return { ...state, bench: { cells: 8, coils, closed: false }, challenge: { index, seed, current, guess: 0, result: null } }
}

function changeBench(state: KvlState, changes: Partial<LoopSettings>): KvlState {
  const unlocked = unlockedIn(state)
  const old = state.bench
  const coil = (i: 0 | 1 | 2) => (unlocked.coils[i] ? (changes.coils?.[i] ?? old.coils[i]) : old.coils[i])
  const bench: LoopSettings = {
    cells: unlocked.cells ? (changes.cells ?? old.cells) : old.cells,
    coils: [coil(0), coil(1), coil(2)],
    closed: unlocked.closed ? (changes.closed ?? old.closed) : old.closed,
  }

  if (state.stage === EXPLORE) {
    const { supply, current, drops } = readLoop(bench)
    const half = current > 0 && drops.some((volts) => Math.abs(volts - supply / 2) < 1e-9)
    return { ...state, bench, explored: { moved: state.explored.moved || current > 0, half: state.explored.half || half } }
  }
  const { current } = state.challenge
  if (state.stage === APPLY && !state.finished && current.kind !== 'missing' && bench.closed && !old.closed) {
    return { ...state, bench, challenge: { ...state.challenge, result: checkLoop(current, bench) } }
  }
  return { ...state, bench }
}
