import type { EndingStep } from '../ending/ending'
import { type JunctionSettings, readJunction } from '../../simulations/kcl/junction'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import {
  type Challenge,
  CHALLENGES,
  checkCoils,
  checkMissing,
  type Flow,
  makeChallenge,
  type Outcome,
} from './challenges'
import { addReading, firstImbalance, type Reading, type Signs, takeReading } from './readings'

export const LAST_REASON = 4
/** Step of the explanation that puts a capacitor at the junction. */
export const CAPACITOR_REASON = 4

/** The coils students predict and then measure, in cm. */
export const PREDICTED = { first: 10, second: 20 }
export const READINGS_NEEDED = 4
/** How far branch 2 has to raise the main current while exploring, in amperes. */
export const RAISE = 2

export type Hunch = 'dims' | 'same' | 'brighter'
export type Afterwards = 'less' | 'same' | 'more'

export interface KclState {
  stage: number
  furthest: number
  bench: JunctionSettings
  hunch: Hunch | null
  explored: { doubled: boolean; raised: boolean }
  /** Lowest main current since branch 1 was last moved. */
  raiseFrom: number
  prediction: { first: number; second: number; afterwards: Afterwards | null; locked: boolean }
  readings: Reading[]
  signs: Signs
  /** The signs balance every reading. */
  balanced: boolean
  reason: number
  /** Seconds since the capacitor was connected. */
  seconds: number
  challenge: {
    index: number
    seed: number
    current: Challenge
    guess: Flow
    result: Outcome | null
  }
  finished: boolean
  /** Step within the ending. */
  ending: EndingStep
}

export type KclAction =
  | { type: 'go'; stage: number }
  | { type: 'bench'; changes: Partial<JunctionSettings> }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'predict'; first?: number; second?: number; afterwards?: Afterwards }
  | { type: 'lockPrediction' }
  | { type: 'record' }
  | { type: 'sign'; signs: Partial<Signs> }
  | { type: 'reason'; step: number }
  | { type: 'clock'; seconds: number }
  | { type: 'guess'; guess: Partial<Flow> }
  | { type: 'checkGuess' }
  | { type: 'retry' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const START: Record<number, Partial<JunctionSettings>> = {
  [WONDER]: { first: 4, second: 4, joined: false },
  [EXPLORE]: { first: 10, second: 10 },
  [PREDICT]: { ...PREDICTED, closed: false },
  [MEASURE]: { ...PREDICTED, closed: false },
}

const benchFor = (stage: number): JunctionSettings => ({
  cells: 8,
  ...PREDICTED,
  closed: true,
  joined: true,
  ...START[stage],
})

export function startKcl(): KclState {
  return {
    stage: WONDER,
    furthest: WONDER,
    bench: benchFor(WONDER),
    hunch: null,
    explored: { doubled: false, raised: false },
    raiseFrom: Infinity,
    prediction: { first: 0.3, second: 0.3, afterwards: null, locked: false },
    readings: [],
    signs: { main: 0, first: 0, second: 0 },
    balanced: false,
    reason: 0,
    seconds: 0,
    challenge: { index: 0, seed: 0, current: makeChallenge('missing', 0), guess: NO_GUESS, result: null },
    finished: false,
    ending: 'solved',
  }
}

const NO_GUESS: Flow = { direction: 'in', current: 0 }

export const predictedMeasured = ({ readings }: KclState) =>
  readings.find((r) => r.firstOhms === PREDICTED.first && r.secondOhms === PREDICTED.second)

export type Unlocked = Partial<Record<keyof JunctionSettings, boolean>>

/** What the student may touch, and whether the magnified fork shows its counts. */
export function kclView(state: KclState): { unlocked: Unlocked; counts: boolean; hints: boolean } {
  const view = { counts: false, hints: false }
  if (state.ending === 'found') return { ...view, unlocked: { first: true, second: true } }
  switch (state.stage) {
    case WONDER:
      return { ...view, unlocked: { joined: state.hunch !== null && !state.bench.joined } }
    case EXPLORE:
      return { ...view, unlocked: { first: true, second: true, closed: true }, hints: !state.explored.doubled && !state.explored.raised }
    case PREDICT:
      return { ...view, unlocked: {} }
    case MEASURE: {
      const free = predictedMeasured(state) !== undefined
      return { ...view, unlocked: { closed: true, first: free, second: free } }
    }
    case APPLY: {
      const open = state.challenge.result === null && !state.finished && state.challenge.current.kind !== 'missing'
      return { ...view, unlocked: { closed: open, first: open && state.challenge.current.kind === 'pair', second: open } }
    }
    default:
      return { ...view, counts: state.stage === EXPLAIN, unlocked: { first: true, second: true, closed: true } }
  }
}

export function canContinue(state: KclState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.bench.joined
    case EXPLORE:
      return state.explored.doubled && state.explored.raised
    case PREDICT:
      return state.prediction.locked
    case MEASURE:
      return predictedMeasured(state) !== undefined && state.readings.length >= READINGS_NEEDED
    case DISCOVER:
      return state.balanced
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

export function kclReducer(state: KclState, action: KclAction): KclState {
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'bench':
      return changeBench(state, action.changes)
    case 'hunch':
      return state.bench.joined ? state : { ...state, hunch: action.hunch }
    case 'predict': {
      if (state.prediction.locked) return state
      const { type: _, ...changes } = action
      return { ...state, prediction: { ...state.prediction, ...changes } }
    }
    case 'lockPrediction':
      return state.prediction.afterwards ? { ...state, prediction: { ...state.prediction, locked: true } } : state
    case 'record': {
      const reading = takeReading(state.bench)
      return reading.main > 0 ? { ...state, readings: addReading(state.readings, reading) } : state
    }
    case 'sign': {
      if (state.balanced) return state
      const signs = { ...state.signs, ...action.signs }
      // Leaving every current out also gives zero, but says nothing about the fork.
      const uses = Object.values(signs).some((sign) => sign !== 0)
      return { ...state, signs, balanced: uses && firstImbalance(signs, state.readings) === null }
    }
    case 'reason':
      return { ...state, reason: Math.min(LAST_REASON, Math.max(0, action.step)), seconds: 0 }
    case 'clock':
      return { ...state, seconds: action.seconds }
    case 'guess':
      return state.challenge.result === 'solved'
        ? state
        : { ...state, challenge: { ...state.challenge, guess: { ...state.challenge.guess, ...action.guess }, result: null } }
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
      // Finishing returns to the opening circuit, now with both coils lit.
      return next < CHALLENGES.length
        ? setChallenge(state, next, state.challenge.seed)
        : { ...state, finished: true, bench: { ...benchFor(WONDER), joined: true } }
    }
    case 'ending':
      if (!state.finished) return state
      // Once the law has its name, the circuit runs so the student can play with it.
      return { ...state, ending: action.step, bench: action.step === 'found' ? { ...state.bench, first: 4, second: 6, closed: true, joined: true } : state.bench }
    case 'restart':
      return startKcl()
  }
}

function enterStage(state: KclState, stage: number): KclState {
  const bench = benchFor(stage)
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), bench, finished: false, ending: 'solved' as const }
  switch (stage) {
    case EXPLORE:
      return { ...entered, raiseFrom: readJunction(bench).main }
    case DISCOVER: {
      // A student who skipped ahead gets readings taken from the same model.
      const missing = !(predictedMeasured(state) && state.readings.length >= READINGS_NEEDED)
      return missing ? { ...entered, readings: sampleReadings().reduce(addReading, state.readings) } : entered
    }
    case EXPLAIN:
      return { ...entered, reason: 0, seconds: 0 }
    case APPLY:
      return setChallenge(entered, 0, state.challenge.seed)
    default:
      return entered
  }
}

const sampleReadings = (): Reading[] =>
  [PREDICTED, { first: 5, second: 5 }, { first: 4, second: 12 }, { first: 15, second: 6 }].map((coils) =>
    takeReading({ ...benchFor(DISCOVER), ...coils }),
  )

function setChallenge(state: KclState, index: number, seed: number): KclState {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  const first = current.kind === 'fuse' ? current.first : 20
  return {
    ...state,
    bench: { ...benchFor(APPLY), first, second: 20, closed: false },
    challenge: { index, seed, current, guess: NO_GUESS, result: null },
  }
}

function changeBench(state: KclState, changes: Partial<JunctionSettings>): KclState {
  const { unlocked } = kclView(state)
  const allowed = Object.fromEntries(Object.entries(changes).filter(([key]) => unlocked[key as keyof JunctionSettings]))
  const bench: JunctionSettings = { ...state.bench, ...allowed }

  if (state.stage === EXPLORE) {
    const { main, first, second } = readJunction(bench)
    const onlySecondMoved = bench.first === state.bench.first && bench.closed && state.bench.closed
    const raiseFrom = onlySecondMoved ? Math.min(state.raiseFrom, main) : main || Infinity
    const split = Math.max(first, second) / Math.min(first, second)
    return {
      ...state,
      bench,
      raiseFrom,
      explored: {
        doubled: state.explored.doubled || Math.abs(split - 2) < 0.03,
        raised: state.explored.raised || main - raiseFrom >= RAISE,
      },
    }
  }

  const { current } = state.challenge
  if (state.stage === APPLY && !state.finished && current.kind !== 'missing' && bench.closed && !state.bench.closed) {
    const result = checkCoils(current, bench.first, bench.second)
    return { ...state, bench: { ...bench, closed: result !== 'blown' }, challenge: { ...state.challenge, result } }
  }
  return { ...state, bench }
}
