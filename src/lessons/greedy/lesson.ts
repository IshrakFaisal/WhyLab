import { fewestCoins, firstWaste, largestFirst, nextTrade, type Till, tradeUp } from '../../engine/change/change'
import { countsOf, EVERYDAY, type Failure, findFailure, isSafe, MACHINE_IDS, type MachineId, MACHINES, type Method, OLD_BRITISH, PUZZLE, PUZZLE_AMOUNT, type Scope, TRIED } from '../../simulations/greedy/tills'
import type { EndingStep } from '../ending/ending'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { type Challenge, CHALLENGES, makeChallenge } from './challenges'

export const [TRADE_REASON, SHORT_REASON, SAFE_REASON, LIMIT_REASON, TABLE_REASON] = [0, 1, 2, 3, 4] as const
export const LAST_REASON = TABLE_REASON
/** A clumsy payment of 14 for the student to trade up. */
export const CLUMSY: readonly number[] = [3, 3, 3, 1, 1, 1, 1, 1]
export const CLUMSY_TILL: Till = MACHINES.C

export type Hunch = 'always' | 'sometimes' | 'never'
/** Tills to play with once the method has its name. */
export const PLAY_TILLS = { puzzle: PUZZLE, nested: MACHINES.C, everyday: EVERYDAY, british: OLD_BRITISH } as const satisfies Record<string, Till>
export type PlayTill = keyof typeof PLAY_TILLS

export interface GreedyState {
  stage: number
  furthest: number
  hunch: Hunch | null
  /** The amount on the machine, and the coins in the student's own tray. */
  amount: number
  paid: readonly number[]
  /** Amounts where the student used fewer coins than the machine. */
  beaten: readonly number[]
  prediction: MachineId | null
  machine: MachineId
  /** The amount each machine was last set to, and every amount it has been tried on. */
  trials: Record<MachineId, { at: number; tried: readonly number[] }>
  rule: { method: Method | null; scope: Scope | null }
  verdict: { failure: Failure | null } | null
  found: boolean
  reason: number
  pile: readonly number[]
  /** The amount shown in the explanation. */
  shown: number
  challenge: {
    index: number
    seed: number
    current: Challenge
    /** Coins paid so far in a paying job. */
    paid: readonly number[]
    answer: number
    result: 'solved' | 'wrong' | null
  }
  play: { till: PlayTill; amount: number }
  finished: boolean
  ending: EndingStep
}

export type GreedyAction =
  | { type: 'go'; stage: number }
  | { type: 'hunch'; hunch: Hunch }
  | { type: 'amount'; amount: number }
  | { type: 'drop'; coin: number }
  | { type: 'takeBack' }
  | { type: 'empty' }
  | { type: 'predict'; machine: MachineId }
  | { type: 'machine'; machine: MachineId }
  | { type: 'try'; amount: number }
  | { type: 'tryAll' }
  | { type: 'rule'; changes: Partial<GreedyState['rule']> }
  | { type: 'testRule' }
  | { type: 'reason'; step: number }
  | { type: 'trade' }
  | { type: 'mess' }
  | { type: 'show'; amount: number }
  | { type: 'answer'; value: number }
  | { type: 'check' }
  | { type: 'newNumbers' }
  | { type: 'nextChallenge' }
  | { type: 'play'; changes: Partial<GreedyState['play']> }
  | { type: 'ending'; step: EndingStep }
  | { type: 'restart' }

const challengeAt = (index: number, seed: number): GreedyState['challenge'] => {
  const current = makeChallenge(CHALLENGES[index]!, seed)
  return { index, seed, current, paid: [], answer: current.kind === 'mint' ? current.till[1]! + 1 : 1, result: null }
}

export const startGreedy = (): GreedyState => ({
  stage: WONDER,
  furthest: WONDER,
  hunch: null,
  amount: PUZZLE_AMOUNT,
  paid: [],
  beaten: [],
  prediction: null,
  machine: 'A',
  trials: { A: { at: 1, tried: [] }, B: { at: 1, tried: [] }, C: { at: 1, tried: [] } },
  rule: { method: null, scope: null },
  verdict: null,
  found: false,
  reason: 0,
  pile: CLUMSY,
  shown: PUZZLE_AMOUNT,
  challenge: challengeAt(0, 0),
  play: { till: 'puzzle', amount: PUZZLE_AMOUNT },
  finished: false,
  ending: 'solved',
})

export const sum = (coins: readonly number[]) => coins.reduce((total, coin) => total + coin, 0)
export const beatSix = ({ beaten }: GreedyState) => beaten.includes(PUZZLE_AMOUNT)
export const beatAnother = ({ beaten }: GreedyState) => beaten.some((amount) => amount !== PUZZLE_AMOUNT)

const ALL_COUNTS = Object.fromEntries(MACHINE_IDS.map((id) => [id, countsOf(MACHINES[id], TRIED)])) as Record<MachineId, ReturnType<typeof countsOf>>
/** What the student has seen of a machine: each tried amount with both coin counts. */
export const seenOf = ({ trials }: GreedyState, id: MachineId) => ALL_COUNTS[id].filter(({ amount }) => trials[id].tried.includes(amount))
/** Amounts where the machine was seen to waste a coin. */
export const caught = (state: GreedyState, id: MachineId) => seenOf(state, id).filter(({ machine, fewest }) => machine > fewest).map(({ amount }) => amount)
/** A machine is understood once it has wasted a coin, or has passed every amount. */
export const isKnown = (state: GreedyState, id: MachineId) => caught(state, id).length > 0 || state.trials[id].tried.length === TRIED

export function canContinue(state: GreedyState): boolean {
  switch (state.stage) {
    case WONDER:
      return state.hunch !== null
    case EXPLORE:
      return beatSix(state) && beatAnother(state)
    case PREDICT:
      return state.prediction !== null
    case MEASURE:
      return MACHINE_IDS.every((id) => isKnown(state, id))
    case DISCOVER:
      return state.found
    case EXPLAIN:
      return state.reason >= LAST_REASON
    default:
      return false
  }
}

/** The till and amount the student is paying right now, if any. */
function payingIn({ stage, amount, paid, challenge }: GreedyState): { till: Till; amount: number; paid: readonly number[] } | null {
  if (stage === EXPLORE) return { till: PUZZLE, amount, paid }
  if (stage === APPLY && challenge.current.kind === 'pay' && challenge.result !== 'solved') return { ...challenge.current, paid: challenge.paid }
  return null
}

/** Coins that still fit in the student's tray. */
export function droppable(state: GreedyState): readonly number[] {
  const paying = payingIn(state)
  return paying ? paying.till.filter((coin) => coin <= paying.amount - sum(paying.paid)) : []
}

function withPaid(state: GreedyState, paid: readonly number[]): GreedyState {
  const { stage, amount, challenge } = state
  if (stage === EXPLORE) {
    const beat = sum(paid) === amount && paid.length < largestFirst(PUZZLE, amount).coins.length
    return { ...state, paid, beaten: beat && !state.beaten.includes(amount) ? [...state.beaten, amount] : state.beaten }
  }
  const job = challenge.current
  if (job.kind !== 'pay') return state
  const result = sum(paid) < job.amount ? null : paid.length === job.fewest ? 'solved' : 'wrong'
  return { ...state, challenge: { ...challenge, paid, result } }
}

/** Whether the last two jobs are answered. Any coin that makes the till safe will do. */
function isRight({ current: job, answer }: GreedyState['challenge']): boolean {
  if (job.kind === 'break') return largestFirst(job.till, answer).coins.length > fewestCoins(job.till, answer)!.length
  return job.kind === 'mint' && isSafe([...job.till, answer])
}

export function greedyReducer(state: GreedyState, action: GreedyAction): GreedyState {
  const { challenge, trials, machine } = state
  switch (action.type) {
    case 'go':
      return enterStage(state, action.stage)
    case 'hunch':
      return state.hunch ? state : { ...state, hunch: action.hunch }
    case 'amount':
      return action.amount === state.amount ? state : { ...state, amount: action.amount, paid: [] }
    case 'drop':
      return droppable(state).includes(action.coin) ? withPaid(state, [...payingIn(state)!.paid, action.coin]) : state
    case 'takeBack': {
      const paying = payingIn(state)
      return paying ? withPaid(state, paying.paid.slice(0, -1)) : state
    }
    case 'empty':
      return payingIn(state) ? withPaid(state, []) : state
    case 'predict':
      return state.prediction ? state : { ...state, prediction: action.machine }
    case 'machine':
      return { ...state, machine: action.machine }
    case 'try': {
      const { tried } = trials[machine]
      return { ...state, trials: { ...trials, [machine]: { at: action.amount, tried: tried.includes(action.amount) ? tried : [...tried, action.amount] } } }
    }
    case 'tryAll':
      return { ...state, trials: { ...trials, [machine]: { at: firstWaste(MACHINES[machine]) ?? TRIED, tried: ALL_COUNTS[machine].map(({ amount }) => amount) } } }
    case 'rule':
      return state.found ? state : { ...state, rule: { ...state.rule, ...action.changes }, verdict: null }
    case 'testRule': {
      const { method, scope } = state.rule
      if (!method || !scope) return state
      const failure = findFailure({ method, scope })
      return { ...state, verdict: { failure }, found: !failure }
    }
    case 'reason':
      return { ...state, reason: Math.min(LAST_REASON, Math.max(0, action.step)), pile: CLUMSY, shown: PUZZLE_AMOUNT }
    case 'trade': {
      const trade = nextTrade(CLUMSY_TILL, state.pile)
      return trade ? { ...state, pile: tradeUp(state.pile, trade) } : state
    }
    case 'mess':
      return { ...state, pile: CLUMSY }
    case 'show':
      return { ...state, shown: action.amount }
    case 'answer':
      return challenge.result === 'solved' ? state : { ...state, challenge: { ...challenge, answer: action.value, result: null } }
    case 'check':
      return challenge.current.kind === 'pay' ? state : { ...state, challenge: { ...challenge, result: isRight(challenge) ? 'solved' : 'wrong' } }
    case 'newNumbers':
      return { ...state, challenge: challengeAt(challenge.index, challenge.seed + 1) }
    case 'nextChallenge':
      if (challenge.result !== 'solved') return state
      return challenge.index + 1 < CHALLENGES.length ? { ...state, challenge: challengeAt(challenge.index + 1, challenge.seed) } : { ...state, finished: true }
    case 'play':
      return { ...state, play: { ...state.play, ...action.changes } }
    case 'ending':
      return state.finished ? { ...state, ending: action.step } : state
    case 'restart':
      return startGreedy()
  }
}

function enterStage(state: GreedyState, stage: number): GreedyState {
  const entered = { ...state, stage, furthest: Math.max(state.furthest, stage), finished: false, ending: 'solved' as const }
  if (stage === EXPLORE) return { ...entered, amount: PUZZLE_AMOUNT, paid: [] }
  if (stage === EXPLAIN) return { ...entered, reason: 0, pile: CLUMSY, shown: PUZZLE_AMOUNT }
  if (stage === APPLY) return { ...entered, challenge: challengeAt(0, state.challenge.seed) }
  return entered
}
