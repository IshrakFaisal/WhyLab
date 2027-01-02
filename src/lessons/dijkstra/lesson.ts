import { allRoutes, costOf, roadBetween, type Road } from '../../engine/graph-algorithms/graph'
import { dijkstra, isDone, lock, lowest, type Pick, type Run, startRun } from '../../engine/graph-algorithms/locking'
import { cheapestNext, fewestRoads } from '../../engine/graph-algorithms/walks'
import { MAIN_MAP, type RoadMap, START, withToll } from '../../simulations/dijkstra/maps'
import { type Failure, findFailure, type Rule } from '../../simulations/dijkstra/rules'
import type { EndingStep } from '../ending/ending'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, makeChallenge } from './challenges'

export const LAST_REASON = 4
/** Steps of the explanation with a bench of their own. */
export const STEPS_REASON = 3
export const PAYING_REASON = 4

export const ROUTES = allRoutes(MAIN_MAP, START, MAIN_MAP.goal).length
/** Every step of the method on the main map. */
export const MAIN_STEPS = dijkstra(MAIN_MAP, START)
export const BEST = MAIN_STEPS.at(-1)!.tags[MAIN_MAP.goal]!.cost
export const FEWEST = fewestRoads(MAIN_MAP, START, MAIN_MAP.goal)!
export const GREEDY = cheapestNext(MAIN_MAP, START, MAIN_MAP.goal)!
export const FEWEST_COST = costOf(MAIN_MAP, FEWEST)!
export const GREEDY_COST = costOf(MAIN_MAP, GREEDY)!

export type Hunch = 'fewest' | 'cheapest-next' | 'all'

/** One finished go at locking every town. */
export interface Attempt {
  order: string
  locks: number
}

export interface DijkstraState {
  stage: number
  furthest: number
  hunch: Hunch | null
  /** The route being driven, starting at A. */
  route: readonly string[]
  /** Cheapest cost to the goal so far. */
  best: number | null
  prediction: { sure: string | null; tag: number; saved: boolean }
  run: Run
  /** Towns in the order they were tapped in this go. */
  order: string
  broke: boolean
  attempts: readonly Attempt[]
  rule: { pick: Pick | null; offers: Rule['offers'] | null }
  verdict: { failure: Failure | null } | null
  found: boolean
  reason: number
  /** Steps of the method shown in the explanation. */
  shown: number
  /** Toll on the road that can pay the driver. */
  pay: number
  challenge: {
    index: number
    seed: number
    current: Challenge
    /** Progress on a locking job. */
    run: Run
    answer: number
    result: 'solved' | 'too-high' | 'too-low' | 'wrong-town' | null
    /** The town picked by mistake. */
    picked: string | null
  }
  /** The map students can change once the method has its name. */
  play: { map: RoadMap; road: Ends }
  finished: boolean
  ending: EndingStep
}
type Ends = { from: string; to: string }

export type DijkstraAction =
  | { type: 'go'; stage: number }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'drive'; town: string }
  | { type: 'goHome' }
  | { type: 'predict'; sure?: string; tag?: number }
  | { type: 'savePrediction' }
  | { type: 'lock'; town: string }
  | { type: 'unlockAll' }
  | { type: 'rule'; changes: Partial<DijkstraState['rule']> }
  | { type: 'testRule' }
  | { type: 'reason'; step: number }
  | { type: 'show'; steps: number }
  | { type: 'pay'; toll: number }
  | { type: 'answer'; value: number }
  | { type: 'check' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'playRoad'; road: Road }
  | { type: 'playToll'; toll: number }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const challengeAt = (index: number, seed: number): DijkstraState['challenge'] => {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  return { index, seed, current, run: startRun(START), answer: current.kind === 'toll' ? current.road.toll : 0, result: null, picked: null }
}

export const startDijkstra = (): DijkstraState => ({
  stage: WONDER,
  furthest: WONDER,
  hunch: null,
  route: [START],
  best: null,
  prediction: { sure: null, tag: 0, saved: false },
  run: startRun(START),
  order: '',
  broke: false,
  attempts: [],
  rule: { pick: null, offers: null },
  verdict: null,
  found: false,
  reason: 0,
  shown: 2,
  pay: 1,
  challenge: challengeAt(0, 0),
  play: { map: MAIN_MAP, road: { from: 'D', to: 'B' } },
  finished: false,
  ending: 'solved',
})

export const hasCleanRun = ({ attempts }: DijkstraState) => attempts.some(({ locks }) => locks === MAIN_MAP.towns.length)

export function canContinue(state: DijkstraState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.hunch !== null
    case EXPLORE:
      return state.best === BEST
    case PREDICT:
      return state.prediction.saved
    case MEASURE:
      return state.broke && hasCleanRun(state)
    case DISCOVER:
      return state.found
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

/** Where the van can go next: along a road to a new town, or back the way it came. */
export function canDrive({ route }: Driving, town: string): boolean {
  const here = route.at(-1)!
  return town !== here && (route.at(-2) === town || (here !== MAIN_MAP.goal && !route.includes(town) && roadBetween(MAIN_MAP, here, town) !== undefined))
}
type Driving = { route: readonly string[] }

export function dijkstraReducer(state: DijkstraState, action: DijkstraAction): DijkstraState {
  const { challenge } = state
  const change = (changes: Partial<DijkstraState['challenge']>): DijkstraState => ({ ...state, challenge: { ...challenge, ...changes } })
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'hunch':
      return state.hunch ? state : { ...state, hunch: action.hunch }
    case 'drive': {
      if (!canDrive(state, action.town)) return state
      const route = state.route.at(-2) === action.town ? state.route.slice(0, -1) : [...state.route, action.town]
      const arrived = action.town === MAIN_MAP.goal ? costOf(MAIN_MAP, route)! : Infinity
      return { ...state, route, best: arrived < (state.best ?? Infinity) ? arrived : state.best }
    }
    case 'goHome':
      return { ...state, route: [START] }
    case 'predict': {
      if (state.prediction.saved) return state
      const { type: _, ...changes } = action
      return { ...state, prediction: { ...state.prediction, ...changes } }
    }
    case 'savePrediction':
      return state.prediction.sure ? { ...state, prediction: { ...state.prediction, saved: true } } : state
    case 'lock':
      return state.stage === APPLY ? lockInJob(state, action.town) : lockOnBench(state, action.town)
    case 'unlockAll':
      return { ...state, run: startRun(START), order: '' }
    case 'rule':
      return state.found ? state : { ...state, rule: { ...state.rule, ...action.changes }, verdict: null }
    case 'testRule': {
      const { pick, offers } = state.rule
      if (!pick || !offers) return state
      const failure = findFailure({ pick, offers })
      return { ...state, verdict: { failure }, found: !failure }
    }
    case 'reason':
      return { ...state, reason: Math.min(LAST_REASON, Math.max(0, action.step)), shown: 2, pay: 1 }
    case 'show':
      return { ...state, shown: action.steps }
    case 'pay':
      return { ...state, pay: action.toll }
    case 'answer':
      return challenge.result === 'solved' ? state : change({ answer: action.value, result: null })
    case 'check': {
      const { current, answer } = challenge
      if (current.kind === 'run') return state
      return change({ result: answer === current.answer ? 'solved' : answer > current.answer ? 'too-high' : 'too-low' })
    }
    case 'newNumbers':
      return { ...state, challenge: challengeAt(challenge.index, challenge.seed + 1) }
    case 'nextChallenge':
      if (challenge.result !== 'solved') return state
      return challenge.index + 1 < CHALLENGES.length ? { ...state, challenge: challengeAt(challenge.index + 1, challenge.seed) } : { ...state, finished: true }
    case 'playRoad':
      return { ...state, play: { ...state.play, road: { from: action.road.from, to: action.road.to } } }
    case 'playToll': {
      const { map, road } = state.play
      return { ...state, play: { road, map: withToll(map, road.from, road.to, action.toll) } }
    }
    case 'ending':
      return state.finished ? { ...state, ending: action.step } : state
    case 'restart':
      return startDijkstra()
  }
}

function enterStage(state: DijkstraState, stage: number): DijkstraState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), finished: false, ending: 'solved' as const }
  if (stage === EXPLORE) return { ...entered, route: [START] }
  if (stage === MEASURE) return { ...entered, run: startRun(START), order: '' }
  if (stage === EXPLAIN) return { ...entered, reason: 0, shown: 2, pay: 1 }
  if (stage === APPLY) return { ...entered, challenge: challengeAt(0, state.challenge.seed) }
  return entered
}

function lockOnBench(state: DijkstraState, town: string): DijkstraState {
  const run = lock(MAIN_MAP, state.run, town)
  if (run === state.run) return state
  const order = state.order + town
  const broke = state.broke || run.last!.offers.some(({ outcome }) => outcome === 'broke')
  return { ...state, run, order, broke, attempts: isDone(run) ? [...state.attempts, { order, locks: run.locks }] : state.attempts }
}

/** In a job, only the lowest tag may be locked. Reaching the goal is enough. */
function lockInJob(state: DijkstraState, town: string): DijkstraState {
  const { challenge } = state
  const { current, run, result } = challenge
  if (current.kind !== 'run' || result === 'solved' || !run.tags[town] || run.locked.includes(town)) return state
  if (!lowest(run).includes(town)) return { ...state, challenge: { ...challenge, result: 'wrong-town', picked: town } }
  return {
    ...state,
    challenge: { ...challenge, run: lock(current.map, run, town, { final: true }), picked: null, result: town === current.map.goal ? 'solved' : null },
  }
}
