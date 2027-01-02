import type { ComponentType, ReactNode } from 'react'

/** A second way takes four steps. Each law reaches the same rule from a different direction. */
export const WAY_STAGES = ['Wonder', 'Explore', 'Predict', 'Discover'] as const
export const [LOOK, TRY, GUESS, FIND] = [0, 1, 2, 3] as const

export type Settings = Record<string, number>

export interface SceneProps<S extends Settings = Settings> {
  settings: S
  /** What the student still has to work out: the one result, or everything the picture measures. */
  hide: false | 'result' | 'all'
  /** Show what each part stands for in a circuit. */
  twin: boolean
  /** Narrow screens get their own drawing. */
  tall: boolean
  running: boolean
}

export interface Way<S extends Settings = Settings> {
  /** Names the picture without naming the law. */
  title: string
  titles: readonly [string, string, string, string]
  /** What the drawing leaves out or exaggerates. */
  caption: string
  Scene: ComponentType<SceneProps<S>>
  /** Nothing in the drawing keeps moving, so it needs no pause button. */
  still?: boolean
  size: { wide: { width: number; height: number }; tall: { width: number; height: number } }
  controls: readonly { key: keyof S & string; label: string; unit: string; unitName: string; min: number; max: number; step: number }[]
  start: S

  wonder: { scene: S; story: ReactNode; question: string; options: readonly string[]; right: number; answer: ReactNode }
  explore: { intro: ReactNode; goals: readonly { text: ReactNode; met: (settings: S) => boolean }[] }
  /** The one result every prediction and claim is about. */
  result: { name: string; unit: string; unitName: string; max: number; step: number; of: (settings: S) => number }
  jobs: readonly { scene: S; question: ReactNode; why: ReactNode }[]

  /** Rules to choose from. Each gives its own figure for the result, so it can be tested. */
  claims: readonly { text: string; predict: (settings: S) => number }[]
  /** Conditions every claim is tried on, simplest first. */
  cases: readonly S[]
  describe: (settings: S) => string

  law: { kind: string; plate: ReactNode; reached: ReactNode }
  /** Each part of this picture beside its part of the circuit. */
  match: readonly (readonly [string, string])[]
  /** Heads the second column of that table. "In the circuit" if left out. */
  there?: string
  why: ReactNode
  firstWay: string
  limits: ReactNode
}

/** The ways are kept in one list, so each forgets the names of its own settings. */
export const erase = <S extends Settings>(way: Way<S>) => way as unknown as Way

const TOLERANCE = 1e-6

/** The simplest condition where a claim's figure differs from the model's. */
export function findCounterexample<S extends Settings>({ cases, result }: Pick<Way<S>, 'cases' | 'result'>, claim: Way<S>['claims'][number]): S | null {
  return cases.find((settings) => Math.abs(claim.predict(settings) - result.of(settings)) > TOLERANCE) ?? null
}

export interface WayState {
  stage: number
  furthest: number
  guess: number | null
  settings: Settings
  met: readonly boolean[]
  job: number
  answer: number
  outcome: 'right' | 'wrong' | null
  /** Every job is done. */
  predicted: boolean
  claim: number | null
  counter: Settings | null
  finished: boolean
}

export type WayAction =
  | { type: 'go'; stage: number }
  | { type: 'guess'; option: number }
  | { type: 'change'; key: string; value: number }
  | { type: 'answer'; value: number }
  | { type: 'check' }
  | { type: 'nextJob' }
  | { type: 'claim'; index: number }
  | { type: 'restart' }

const meets = (way: Way, settings: Settings) => way.explore.goals.map(({ met }) => met(settings))

export const startWay = (way: Way): WayState => ({
  stage: LOOK,
  furthest: LOOK,
  guess: null,
  settings: way.start,
  met: meets(way, way.start),
  job: 0,
  answer: 0,
  outcome: null,
  predicted: false,
  claim: null,
  counter: null,
  finished: false,
})

export function canContinue({ stage, guess, met, predicted }: WayState): boolean {
  return stage === LOOK ? guess !== null : stage === TRY ? met.every(Boolean) : stage === GUESS && predicted
}

export function wayReducer(way: Way, state: WayState, action: WayAction): WayState {
  switch (action.type) {
    case 'go': {
      const open = Math.min(FIND, Math.max(state.furthest, state.stage + 1))
      if (action.stage < LOOK || action.stage > open) return state
      return { ...state, stage: action.stage, furthest: Math.max(state.furthest, action.stage) }
    }
    case 'guess':
      return state.guess === null ? { ...state, guess: action.option } : state
    case 'change': {
      const settings = { ...state.settings, [action.key]: action.value }
      const now = meets(way, settings)
      // Goals belong to the exploring step, and stay done once reached.
      return { ...state, settings, met: state.stage === TRY ? state.met.map((done, i) => done || now[i]!) : state.met }
    }
    case 'answer':
      return state.outcome === 'right' ? state : { ...state, answer: action.value, outcome: null }
    case 'check': {
      const right = Math.abs(state.answer - way.result.of(way.jobs[state.job]!.scene)) <= way.result.step / 2
      return { ...state, outcome: right ? 'right' : 'wrong', predicted: state.predicted || (right && state.job === way.jobs.length - 1) }
    }
    case 'nextJob':
      return state.outcome === 'right' && state.job < way.jobs.length - 1 ? { ...state, job: state.job + 1, answer: 0, outcome: null } : state
    case 'claim': {
      const claim = way.claims[action.index]
      if (!claim) return state
      const counter = findCounterexample(way, claim)
      return { ...state, claim: action.index, counter, settings: counter ?? state.settings, finished: state.finished || !counter }
    }
    case 'restart':
      return startWay(way)
  }
}
