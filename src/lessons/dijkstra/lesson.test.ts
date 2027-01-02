import { describe, expect, it } from 'vitest'
import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { dijkstra, lock, lowest } from '../../engine/graph-algorithms/locking'
import { START, testMaps, withoutRoad, withToll } from '../../simulations/dijkstra/maps'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { MAX_TOLL, makeChallenge } from './challenges'
import { BEST, canContinue, canDrive, type DijkstraAction, dijkstraReducer, type DijkstraState, FEWEST, FEWEST_COST, GREEDY, GREEDY_COST, LAST_REASON, MAIN_STEPS, ROUTES, startDijkstra } from './lesson'
import { PIECES, type Piece, ROUND, troubleWith } from './method'

const play = (state: DijkstraState, ...actions: DijkstraAction[]) => actions.reduce(dijkstraReducer, state)
const at = (stage: number) => play(startDijkstra(), { type: 'go', stage })
const drive = (towns: string): DijkstraAction[] => [...towns].map((town) => ({ type: 'drive', town }))
const locks = (towns: string): DijkstraAction[] => [...towns].map((town) => ({ type: 'lock', town }))
const SEEDS = Array.from({ length: 40 }, (_, seed) => seed)

describe('the figures the lesson states', () => {
  it('come from the map', () => {
    expect([ROUTES, BEST, FEWEST_COST, GREEDY_COST]).toEqual([21, 13, 19, 20])
    expect([FEWEST.join(''), GREEDY.join('')]).toEqual(['ADG', 'ACFDBEG'])
  })

  it('leave D at 5, B at 7 and F at 4 once A and C are locked', () => {
    const { tags, locked } = MAIN_STEPS[2]!
    expect(locked).toEqual(['A', 'C'])
    expect([tags.D!.cost, tags.B!.cost, tags.F!.cost]).toEqual([5, 7, 4])
  })

  it('never let a locked price be lower than the one before, on any map without negative tolls', () => {
    for (const map of testMaps()) {
      const final = dijkstra(map, START).at(-1)!
      const prices = final.locked.map((town) => final.tags[town]!.cost)
      expect(prices).toEqual([...prices].sort((a, b) => a - b))
    }
  })
})

describe('moving through the lesson', () => {
  it('opens each step only when its work is done', () => {
    expect(canContinue(at(WONDER))).toBe(false)
    expect(canContinue(play(at(WONDER), { type: 'hunch', hunch: 'all' }))).toBe(true)
    expect(canContinue(play(at(EXPLORE), ...drive('DG')))).toBe(false)
    expect(canContinue(play(at(EXPLORE), ...drive('CDBEG')))).toBe(true)
    expect(canContinue(play(at(PREDICT), { type: 'savePrediction' }))).toBe(false)
    expect(canContinue(play(at(PREDICT), { type: 'predict', sure: 'C' }, { type: 'savePrediction' }))).toBe(true)
    expect(canContinue(play(at(EXPLAIN), { type: 'reason', step: LAST_REASON }))).toBe(true)
    expect(canContinue(at(APPLY))).toBe(false)
  })

  it('drives only along roads, turns back, and stops at the flag', () => {
    const there = play(at(EXPLORE), ...drive('DG'))
    expect(there.best).toBe(19)
    expect(canDrive(there, 'E')).toBe(false)
    expect(play(there, { type: 'drive', town: 'D' }).route).toEqual(['A', 'D'])
    expect(canDrive({ route: ['A'] }, 'G')).toBe(false)
    expect(play(there, { type: 'goHome' }).route).toEqual(['A'])
  })

  it('needs both a broken lock and a clean run before the rule', () => {
    const broke = play(at(MEASURE), ...locks('ADC'))
    expect(broke.broke).toBe(true)
    expect(broke.run.locked).not.toContain('D')
    const clean = play(broke, { type: 'unlockAll' }, ...locks('ACFDBEG'))
    expect(clean.attempts.at(-1)).toEqual({ order: 'ACFDBEG', locks: 7 })
    expect(canContinue(clean)).toBe(true)
    expect(canContinue(play(at(MEASURE), ...locks('ACFDBEG')))).toBe(false)
  })

  it('reaches 13 at the flag whatever order is used', () => {
    let state = play(at(MEASURE), ...locks('ADBEGCF'))
    while (Object.keys(state.run.tags).some((town) => !state.run.locked.includes(town))) {
      const town = Object.keys(state.run.tags).filter((name) => !state.run.locked.includes(name)).sort().at(-1)!
      state = play(state, { type: 'lock', town })
    }
    expect(state.run.tags.G!.cost).toBe(13)
    expect(state.run.locks).toBeGreaterThan(7)
  })

  it('accepts only the lowest tag with dropping prices as the rule', () => {
    const test = (rule: DijkstraState['rule']) => play(at(DISCOVER), { type: 'rule', changes: rule }, { type: 'testRule' })
    expect(test({ pick: null, offers: 'lower' }).verdict).toBeNull()
    const wrong = test({ pick: 'cheapest-road', offers: 'lower' })
    expect(wrong.found).toBe(false)
    expect(wrong.verdict!.failure).not.toBeNull()
    expect(test({ pick: 'lowest-tag', offers: 'lower' }).found).toBe(true)
  })

  it('changes a toll on the finished map, and starts again from the beginning', () => {
    const state = play(at(APPLY), { type: 'playRoad', road: { from: 'A', to: 'C', toll: 2 } }, { type: 'playToll', toll: 9 })
    expect(state.play.map.roads.find(({ from, to }) => from + to === 'AC')!.toll).toBe(9)
    expect(play(state, { type: 'restart' })).toEqual(startDijkstra())
  })
})

describe('the jobs', () => {
  it('ask for a tag that really drops to the answer', () => {
    for (const seed of SEEDS) {
      const job = makeChallenge('tag', seed)
      if (job.kind !== 'tag') throw new Error('wrong job')
      expect(job.run.tags[job.town]!.cost).toBeGreaterThan(job.answer)
      expect(lock(job.map, job.run, job.next).tags[job.town]!.cost).toBe(job.answer)
    }
  })

  it('reach the real cheapest price when the lowest tag is always locked', () => {
    for (const seed of SEEDS) {
      const job = makeChallenge('run', seed)
      if (job.kind !== 'run') throw new Error('wrong job')
      let state: DijkstraState = { ...at(APPLY), challenge: { ...at(APPLY).challenge, current: job } }
      while (state.challenge.result !== 'solved') state = play(state, { type: 'lock', town: lowest(state.challenge.run)[0]! })
      expect(state.challenge.run.tags[job.map.goal]!.cost).toBe(bellmanFord(job.map, START).costs[job.map.goal])
    }
  })

  it('name the highest toll that keeps the van, and lose it one coin later', () => {
    for (const seed of SEEDS) {
      const job = makeChallenge('toll', seed)
      if (job.kind !== 'toll') throw new Error('wrong job')
      const { from, to } = job.road
      const cost = (toll: number) => bellmanFord(withToll(job.map, from, to, toll), START).costs[job.map.goal]
      expect(bellmanFord(withoutRoad(job.map, from, to), START).costs[job.map.goal]).toBe(job.rival)
      expect([cost(job.answer - 1), cost(job.answer), cost(job.answer + 1)]).toEqual([job.rival - 1, job.rival, job.rival])
      expect(job.answer).toBeLessThanOrEqual(MAX_TOLL)
    }
  })

  it('point out a town whose tag is not the lowest, and say when an answer is too high or low', () => {
    let state = play(at(APPLY), { type: 'nextChallenge' })
    expect(state.challenge.index).toBe(0)
    const { current } = state.challenge
    if (current.kind !== 'tag') throw new Error('wrong job')
    expect(play(state, { type: 'answer', value: current.answer + 1 }, { type: 'check' }).challenge.result).toBe('too-high')
    expect(play(state, { type: 'answer', value: current.answer - 1 }, { type: 'check' }).challenge.result).toBe('too-low')
    state = play(state, { type: 'answer', value: current.answer }, { type: 'check' }, { type: 'nextChallenge' }, ...locks('A'))
    const costs = state.challenge.run.tags
    const dearest = Object.keys(costs).filter((town) => town !== 'A').sort((a, b) => costs[b]!.cost - costs[a]!.cost)[0]!
    const wrong = play(state, { type: 'lock', town: dearest })
    expect(wrong.challenge).toMatchObject({ result: 'wrong-town', picked: dearest })
    expect(play(state, { type: 'newNumbers' }).challenge.seed).toBe(1)
  })
})

describe('writing the method down', () => {
  const all = Object.keys(PIECES) as Piece[]
  const rounds = (length: number): Piece[][] => (length === 0 ? [[]] : rounds(length - 1).flatMap((steps) => all.filter((piece) => !steps.includes(piece)).map((piece) => [...steps, piece])))

  it('accepts only the lowest tag first, then locking and offering in either order', () => {
    expect(rounds(ROUND).filter((steps) => !troubleWith(steps)).map((steps) => steps.join(' '))).toEqual(['lowest lock total', 'lowest total lock'])
  })

  it('shows a wrong method failing on three roads, with the real price', () => {
    for (const steps of rounds(ROUND)) {
      const trouble = troubleWith(steps)
      if (trouble?.kind !== 'wrong') continue
      expect(trouble.map.roads, steps.join(' ')).toHaveLength(3)
      expect(trouble.truth).toBe(bellmanFord(trouble.map, START).costs[trouble.town])
      expect(trouble.claimed).not.toBe(trouble.truth)
    }
  })
})
