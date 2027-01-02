import { describe, expect, it } from 'vitest'
import { collide, type Crash } from '../../engine/mechanics/collision'
import { DIALS, OPENING } from '../../simulations/momentum/crashes'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { CHALLENGES, makeChallenge } from './challenges'
import { canContinue, EXPLORE_GOALS, HEAD_ON, HEAVY, jobCrash, LAST_REASON, MEASURE_GOALS, type MomentumAction, momentumReducer, type MomentumState, startMomentum, WHY } from './lesson'

const play = (state: MomentumState, ...actions: MomentumAction[]) => actions.reduce(momentumReducer, state)
const at = (stage: number) => play(startMomentum(), { type: 'go', stage })
const run = (state: MomentumState, crash: Crash) => play(state, { type: 'load', crash }, { type: 'launch' }, { type: 'settle' })

describe('the crash lesson', () => {
  it('runs the opening crash after a guess, and keeps the guess', () => {
    const state = play(startMomentum(), { type: 'hunch', hunch: 'same' }, { type: 'hunch', hunch: 'half' })
    expect(state).toMatchObject({ hunch: 'same', phase: 'moving', crash: OPENING })
    expect(canContinue(state)).toBe(false)
    expect(canContinue(play(state, { type: 'settle' }))).toBe(true)
  })

  it('ticks a goal only once its crash is over', () => {
    let state = play(at(EXPLORE), { type: 'dial', key: 'e', value: 1 }, { type: 'launch' })
    expect(state.met).toEqual([false, false, false])
    expect(play(state, { type: 'dial', key: 'e', value: 0 }).crash.e).toBe(1)
    state = play(state, { type: 'settle' })
    expect(state.met).toEqual([true, false, false])
    state = run(run(state, { ...OPENING, m2: 4, e: 1 }), { ...OPENING, m1: 4, e: 1 })
    expect(canContinue(state)).toBe(true)
  })

  it('has goals the sliders can reach', () => {
    const values = (key: string) => {
      const { min, max, step } = DIALS.find((dial) => dial.key === key)!
      return Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => Number((min + i * step).toFixed(1)))
    }
    const every = values('m1').flatMap((m1) => values('m2').flatMap((m2) => values('e').map((e) => ({ ...OPENING, m1, m2, e }))))
    for (const goal of EXPLORE_GOALS) expect(every.some(goal)).toBe(true)
    expect(MEASURE_GOALS.map((goal) => goal(HEAVY))).toEqual([true, false, false])
    expect(MEASURE_GOALS.map((goal) => goal(HEAD_ON))).toEqual([false, true, false])
  })

  it('saves predictions once, and quotes true results for both crashes', () => {
    expect(play(at(PREDICT), { type: 'savePrediction' }).prediction.saved).toBe(false)
    const state = play(at(PREDICT), { type: 'predict', pair: 1.5, headOn: 'stop' }, { type: 'savePrediction' }, { type: 'predict', pair: 3 })
    expect(state.prediction).toEqual({ pair: 1.5, headOn: 'stop', saved: true })
    expect(collide(HEAVY)).toEqual({ v1: 1, v2: 1 })
    expect(collide(HEAD_ON)).toEqual({ v1: 0, v2: 0 })
  })

  it('logs each crash once, and continues when all three kinds are there', () => {
    let state = run(run(at(MEASURE), HEAVY), HEAVY)
    expect(state.readings).toEqual([HEAVY])
    state = run(run(state, HEAD_ON), WHY)
    expect(state.readings).toHaveLength(3)
    expect(canContinue(state)).toBe(true)
  })

  it('runs the crash that breaks a total, rejects an empty one and accepts momentum', () => {
    const wrong = play(at(DISCOVER), { type: 'testTotal' })
    expect(wrong).toMatchObject({ found: null, phase: 'moving', crash: { m1: 2, m2: 1, v1: 3, v2: 0, e: 0 } })
    expect(play(at(DISCOVER), { type: 'write', source: 'm1 + m2' }, { type: 'testTotal' })).toMatchObject({ found: null, verdict: { trivial: true } })
    expect(play(at(DISCOVER), { type: 'write', source: 'm1*' }, { type: 'testTotal' }).verdict).toBeNull()
    const found = play(wrong, { type: 'write', source: 'm2*v2 + m1*v1' }, { type: 'testTotal' })
    expect(found.found).toEqual({ plain: true })
    expect(play(found, { type: 'write', source: 'v1' }).source).toBe('m2*v2 + m1*v1')
  })

  it('walks through the explanation and waits at the friction step', () => {
    const state = play(at(EXPLAIN), { type: 'reason', step: LAST_REASON + 3 })
    expect(state).toMatchObject({ reason: LAST_REASON, phase: 'ready', crash: WHY })
    expect(canContinue(state)).toBe(true)
    expect(play(state, { type: 'friction', value: 0.4 }).friction).toBe(0.4)
  })

  it('opens every step again from the start', () => {
    for (const stage of [WONDER, EXPLORE, PREDICT, MEASURE, DISCOVER, EXPLAIN, APPLY]) expect(at(stage)).toMatchObject({ stage, finished: false })
    expect(play(at(APPLY), { type: 'restart' })).toEqual(startMomentum())
  })
})

describe('the jobs', () => {
  it('have answers on a slider step that the model agrees with', () => {
    for (const kind of CHALLENGES)
      for (let seed = 0; seed < 60; seed += 1) {
        const { crash, answer } = makeChallenge(kind, seed)
        expect(Number.isInteger(answer * 2)).toBe(true)
        expect(answer).toBeGreaterThan(1)
        expect(answer).toBeLessThanOrEqual(kind === 'mystery' ? 4 : 3)
        const after = collide(crash)
        if (kind === 'pair') expect(after.v1).toBeCloseTo(answer, 9)
        if (kind === 'mystery') expect(crash.m2).toBe(answer)
        if (kind === 'stop') expect(after.v1).toBeCloseTo(0, 9)
      }
  })

  it('change their numbers on request', () => {
    for (const kind of CHALLENGES) expect(makeChallenge(kind, 1)).not.toEqual(makeChallenge(kind, 0))
  })

  it('run to the end of the lesson', () => {
    let state = at(APPLY)
    for (const kind of CHALLENGES) {
      const { current } = state.challenge
      expect(current.kind).toBe(kind)
      state = play(state, { type: 'answer', value: current.answer - 0.5 }, { type: 'check' })
      expect(state.challenge.result).toBe('too-low')
      expect(play(state, { type: 'answer', value: 4 }).challenge.answer).toBe(current.answer - 0.5)
      if (kind === 'stop') expect(collide(jobCrash(state.challenge)).v1).toBeGreaterThan(0)
      state = play(state, { type: 'settle' }, { type: 'nextChallenge' }, { type: 'answer', value: current.answer }, { type: 'check' }, { type: 'settle' })
      expect(state.challenge.result).toBe('solved')
      state = play(state, { type: 'nextChallenge' })
    }
    expect(state).toMatchObject({ finished: true, ending: 'solved' })
    expect(play(state, { type: 'ending', step: 'found' })).toMatchObject({ ending: 'found', crash: WHY })
    expect(play(at(APPLY), { type: 'ending', step: 'found' }).ending).toBe('solved')
  })
})
