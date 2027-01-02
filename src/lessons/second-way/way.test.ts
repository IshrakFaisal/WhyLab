import { describe, expect, it } from 'vitest'
import { CONCEPTS } from '../../concepts/concepts'
import { type Cups, heatOf } from '../../simulations/kvl/cups'
import { canContinue, FIND, findCounterexample, GUESS, LOOK, startWay, TRY, type WayAction, wayReducer } from './way'
import { startWays, WAYS, waysReducer } from './ways'

const play = (id: keyof typeof WAYS, ...actions: WayAction[]) => actions.reduce((state, action) => wayReducer(WAYS[id], state, action), startWay(WAYS[id]))

/** The first failing case of each wrong rule: what the rule says, and what the model gives. */
const FAILURES = {
  'ohms-law': [
    { rule: 0, at: { height: 10, tube: 30 }, says: 0, gives: 1 / 3 },
    { rule: 2, at: { height: 10, tube: 10 }, says: 0.5, gives: 1 },
  ],
  kcl: [
    { rule: 0, at: { left: 1, right: 1 }, says: 2, gives: 0 },
    { rule: 1, at: { left: 1, right: 1 }, says: 1, gives: 0 },
  ],
  kvl: [
    { rule: 0, at: { cells: 4, one: 3, two: 3, three: 6 }, says: 60, gives: 90 },
    { rule: 2, at: { cells: 4, one: 3, two: 3, three: 3 }, says: 180, gives: 80 },
  ],
  thevenin: [
    { rule: 0, at: { load: 0, mark: 12, weight: 6 }, says: 9, gives: 12 },
    { rule: 1, at: { load: 2, mark: 12, weight: 6 }, says: 4, gives: 9 },
  ],
  norton: [
    { rule: 0, at: { battery: 18, held: 4 }, says: 3, gives: 2 },
    { rule: 1, at: { battery: 18, held: 4 }, says: 3 - 4 / 12, gives: 2 },
  ],
  dijkstra: [
    { rule: 0, at: { lift: 80, ab: 10, ac: 10, bc: 10 }, says: 55, gives: 25 },
    { rule: 1, at: { lift: 80, ab: 10, ac: 10, bc: 10 }, says: 30, gives: 25 },
  ],
  momentum: [
    { rule: 0, at: { a: 60, b: 40, v: 1 }, says: 1, gives: 1.5 },
    { rule: 1, at: { a: 60, b: 40, v: 1 }, says: 2 / 3, gives: 1.5 },
  ],
  'newton-raphson': [
    { rule: 0, at: { area: 12, width: 4 }, says: Math.sqrt(12), gives: 3.5 },
    { rule: 2, at: { area: 16, width: 4 }, says: 2, gives: 4 },
  ],
  greedy: [
    { rule: 0, at: { bag: 3, a: 2, b: 4, c: 2 }, says: 6, gives: 12 },
    { rule: 1, at: { bag: 3, a: 2, b: 6, c: 4 }, says: 12, gives: 18 },
  ],
} as const

describe.each(CONCEPTS.map(({ id }) => id))('the second way to %s', (id) => {
  const way = WAYS[id]

  it('has one rule that fits every case, and a counterexample for each of the others', () => {
    const wrong = FAILURES[id].map(({ rule }) => rule as number)
    way.claims.forEach((claim, index) => {
      if (!wrong.includes(index)) expect(findCounterexample(way, claim), claim.text).toBeNull()
    })
    expect(way.claims.length - wrong.length).toBe(1)
    for (const { rule, at, says, gives } of FAILURES[id]) {
      const claim = way.claims[rule]!
      expect(findCounterexample(way, claim)).toEqual(at)
      expect(claim.predict(at)).toBeCloseTo(says, 9)
      expect(way.result.of(at)).toBeCloseTo(gives, 9)
    }
  })

  it('asks only for predictions its slider can give', () => {
    for (const { scene } of way.jobs) {
      const answer = way.result.of(scene)
      expect(answer).toBeGreaterThan(0)
      expect(answer).toBeLessThanOrEqual(way.result.max)
      expect(Math.abs(answer / way.result.step - Math.round(answer / way.result.step))).toBeLessThan(1e-9)
    }
  })

  it('explains each prediction with the figure the model gives', () => {
    for (const { scene, why } of way.jobs) expect(String(why)).toMatch(new RegExp(`(^|[^\\d.])${String(way.result.of(scene)).replace('.', '\\.')}([^\\d]|$)`))
  })

  it('has goals that are open at the start of exploring and can all be reached', () => {
    expect(way.explore.goals.every(({ met }) => met(way.start))).toBe(false)
    const values = way.controls.map(({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step))
    const every = values.reduce<Record<string, number>[]>((sets, options, i) => sets.flatMap((set) => options.map((value) => ({ ...set, [way.controls[i]!.key]: value }))), [{}])
    for (const { text, met } of way.explore.goals) expect(every.some(met), String(text)).toBe(true)
  })

  it('never names the law before it is found', () => {
    const words = JSON.stringify([way.title, way.titles.slice(0, 3), way.wonder, way.explore, way.jobs, way.claims.map(({ text }) => text)])
    expect(words).not.toMatch(/Ohm’s|Ohm's|Kirchhoff|Thevenin|Norton|Dijkstra|momentum|newton|raphson|greedy/i)
  })
})

it('quotes the heat in each cup as the model gives it', () => {
  for (const { scene, question, why } of WAYS.kvl.jobs) {
    const { given, cups } = heatOf(scene as Cups)
    expect(String(question)).toContain(`gave ${given} J. Cup 1 got ${cups[0]} J and cup 2 got ${cups[1]} J`)
    expect(String(why)).toContain(`${given} − ${cups[0]} − ${cups[1]} = ${cups[2]} J`)
  }
})

describe('the steps of a second way', () => {
  it('opens one step at a time and lets a finished step be visited again', () => {
    expect(play('kcl', { type: 'go', stage: GUESS }).stage).toBe(LOOK)
    const there = play('kcl', { type: 'go', stage: TRY }, { type: 'go', stage: GUESS }, { type: 'go', stage: LOOK })
    expect(there).toMatchObject({ stage: LOOK, furthest: GUESS })
    expect(wayReducer(WAYS.kcl, there, { type: 'go', stage: GUESS }).stage).toBe(GUESS)
    expect(wayReducer(WAYS.kcl, there, { type: 'go', stage: FIND }).stage).toBe(LOOK)
  })

  it('keeps the first guess', () => {
    const state = play('kvl', { type: 'guess', option: 0 }, { type: 'guess', option: 1 })
    expect(state.guess).toBe(0)
    expect(canContinue(state)).toBe(true)
  })

  it('keeps a goal once it is reached, and continues when all are', () => {
    const change = (key: string, value: number): WayAction => ({ type: 'change', key, value })
    let state = play('ohms-law', { type: 'go', stage: TRY }, change('height', 60), change('tube', 10))
    expect(state.met).toEqual([true, false, false])
    state = [change('tube', 60), change('height', 30), change('tube', 30)].reduce((now, action) => wayReducer(WAYS['ohms-law'], now, action), state)
    expect(state.met).toEqual([true, true, true])
    expect(canContinue(state)).toBe(true)
  })

  it('checks predictions one job at a time', () => {
    const wrong = play('kcl', { type: 'go', stage: TRY }, { type: 'go', stage: GUESS }, { type: 'answer', value: 3.5 }, { type: 'check' })
    expect(wrong.outcome).toBe('wrong')
    expect(wayReducer(WAYS.kcl, wrong, { type: 'nextJob' })).toBe(wrong)
    const actions: WayAction[] = [{ type: 'answer', value: 1.5 }, { type: 'check' }, { type: 'answer', value: 6 }, { type: 'nextJob' }, { type: 'answer', value: 5 }, { type: 'check' }]
    const done = actions.reduce((now, action) => wayReducer(WAYS.kcl, now, action), wrong)
    expect(done).toMatchObject({ job: 1, outcome: 'right', predicted: true })
    expect(canContinue(done)).toBe(true)
    expect(wayReducer(WAYS.kcl, done, { type: 'nextJob' })).toBe(done)
  })

  it('shows the failing case on the bench, and finishes only on the right rule', () => {
    const wrong = play('norton', { type: 'claim', index: 0 })
    expect(wrong).toMatchObject({ finished: false, settings: { battery: 18, held: 4 } })
    const right = wayReducer(WAYS.norton, wrong, { type: 'claim', index: 2 })
    expect(right).toMatchObject({ finished: true, counter: null })
    expect(wayReducer(WAYS.norton, right, { type: 'claim', index: 0 }).finished).toBe(true)
    expect(wayReducer(WAYS.norton, right, { type: 'claim', index: 9 })).toBe(right)
    expect(wayReducer(WAYS.norton, right, { type: 'restart' })).toEqual(startWay(WAYS.norton))
  })

  it('keeps each law’s progress apart', () => {
    const states = waysReducer(startWays(), { concept: 'kvl', action: { type: 'guess', option: 1 } })
    expect(states.kvl.guess).toBe(1)
    expect(states.kcl.guess).toBeNull()
  })
})
