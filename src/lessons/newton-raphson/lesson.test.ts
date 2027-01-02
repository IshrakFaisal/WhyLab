import { describe, expect, it } from 'vitest'
import { guessOf } from '../../simulations/newton-raphson/bench'
import { LOOPING, runFrom } from '../../simulations/newton-raphson/curves'
import { lineAt } from '../../simulations/newton-raphson/lines'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT } from '../stages'
import { allChallenges, CHALLENGES, DIALS, makeChallenge, RESCUE_LINES, rescues } from './challenges'
import { canContinue, FIRST_LINE, LAST_REASON, LOST_REASON, measured, type NewtonAction, newtonReducer, type NewtonState, startNewton, STEEP_LINE, UPRIGHT } from './lesson'

const play = (state: NewtonState, ...actions: NewtonAction[]) => actions.reduce(newtonReducer, state)
const follow = (times: number): NewtonAction[] => Array.from({ length: times }, () => ({ type: 'follow' }))
const at = (stage: number) => play(startNewton(), { type: 'go', stage })

describe('the opening puzzle', () => {
  it('stops after four lines, with a guess before them', () => {
    const state = play(startNewton(), { type: 'hunch', hunch: 5 }, ...follow(6))
    expect(state.bench.rounds).toBe(4)
    expect(canContinue(state)).toBe(true)
    expect(guessOf(state.bench)).toBeCloseTo(Math.SQRT2, 11)
    expect(canContinue(play(startNewton(), ...follow(4)))).toBe(false)
  })
})

describe('exploring', () => {
  it('ticks each goal when it happens', () => {
    const over = play(at(EXPLORE), { type: 'start', value: 0.5 }, ...follow(4))
    expect(over.met).toEqual([true, false, false])
    const left = play(over, { type: 'start', value: -2 }, ...follow(4))
    expect(left.met).toEqual([true, true, false])
    const level = play(left, { type: 'start', value: 0 })
    expect(level.met[2]).toBe(false)
    expect(canContinue(play(level, ...follow(1)))).toBe(true)
  })

  it('takes a line back', () => {
    expect(play(at(EXPLORE), ...follow(2), { type: 'back' }).bench.rounds).toBe(1)
    expect(play(at(EXPLORE), { type: 'back' }).bench.rounds).toBe(0)
  })
})

describe('measuring', () => {
  it('compares two lines of the same height and different slopes', () => {
    expect([FIRST_LINE, STEEP_LINE].map(lineAt)).toMatchObject([
      { height: 6, slope: 6, next: 2 },
      { height: 6, slope: 10, next: 1.4 },
    ])
  })

  it('logs every line once', () => {
    const state = play(at(MEASURE), ...follow(1), { type: 'back' }, ...follow(1), { type: 'load', at: STEEP_LINE }, ...follow(1))
    expect(state.readings).toHaveLength(2)
    expect(measured(state)).toEqual([true, true, false])
    const below = play(state, { type: 'load', at: FIRST_LINE }, { type: 'start', value: 1 }, ...follow(1))
    expect(canContinue(below)).toBe(true)
  })

  it('needs a saved prediction first', () => {
    const state = play(at(PREDICT), { type: 'predict', lands: 2 }, { type: 'savePrediction' })
    expect(canContinue(state)).toBe(false)
    const saved = play(state, { type: 'predict', steeper: 'nearer' }, { type: 'savePrediction' }, { type: 'predict', lands: 1 })
    expect(saved.prediction).toEqual({ lands: 2, steeper: 'nearer', saved: true })
  })
})

describe('finding the formula', () => {
  it('puts the line that breaks it on the bench', () => {
    const state = play(at(DISCOVER), { type: 'write', source: 'x/2 + 1/x' }, { type: 'testFormula' })
    expect(state.verdict?.at).toEqual({ spec: { kind: 'square', c: 3 }, start: 1 })
    expect(state.bench).toMatchObject({ spec: { kind: 'square', c: 3 }, start: 1, rounds: 1 })
    expect(state.found).toBe(false)
  })

  it('accepts x − f/s and then leaves it alone', () => {
    const state = play(at(DISCOVER), { type: 'write', source: 'x - f/s' }, { type: 'testFormula' }, { type: 'write', source: 'x' })
    expect(state).toMatchObject({ found: true, source: 'x - f/s' })
    expect(play(at(DISCOVER), { type: 'write', source: 'x - y' }, { type: 'testFormula' }).found).toBe(false)
  })
})

describe('why, and where it stops working', () => {
  it('breaks the first two claims about starts on the bench', () => {
    const last = play(at(EXPLAIN), { type: 'reason', step: LOST_REASON })
    const level = play(last, { type: 'claim', claim: 'any' }, { type: 'testClaim' })
    expect(level.bench).toMatchObject({ start: 0, stuck: true })
    const loop = play(last, { type: 'claim', claim: 'sloped' }, { type: 'testClaim' })
    expect(loop.bench).toMatchObject({ spec: LOOPING, start: 0, rounds: 2 })
    const close = play(last, { type: 'claim', claim: 'close' }, { type: 'testClaim' })
    expect(close.lost).toMatchObject({ tested: true, failure: null })
    expect(runFrom(play(close, { type: 'load', at: UPRIGHT }).bench).outcome).toBe('runs-away')
  })

  it('opens the jobs only after the last step', () => {
    expect(canContinue(at(EXPLAIN))).toBe(false)
    expect(canContinue(play(at(EXPLAIN), { type: 'reason', step: LAST_REASON }))).toBe(true)
  })
})

describe('the jobs', () => {
  it('puts every answer on its slider', () => {
    for (const { kind, at: job, answer } of allChallenges()) {
      if (kind === 'rescue') continue
      const { min, max, step } = DIALS[kind]
      expect(answer).toBeGreaterThanOrEqual(min)
      expect(answer).toBeLessThanOrEqual(max)
      expect((answer - min) / step).toBeCloseTo(Math.round((answer - min) / step), 6)
      expect(answer).not.toBe(job.start)
    }
  })

  it('has a rescue for every lost start, and 0 is never one', () => {
    for (const { at: job } of allChallenges().filter(({ kind }) => kind === 'rescue')) {
      expect(rescues(job.spec, 0)).toBe(false)
      expect(rescues(job.spec, -2)).toBe(true)
    }
  })

  it('never repeats the same numbers twice running', () => {
    for (const kind of CHALLENGES) for (let seed = 0; seed < 20; seed += 1) expect(makeChallenge(kind, seed)).not.toEqual(makeChallenge(kind, seed + 1))
  })

  it('runs through all three to the ending', () => {
    let state = at(APPLY)
    const answer = () => (state.challenge.current.kind === 'rescue' ? -2 : state.challenge.current.answer)
    state = play(state, { type: 'answer', value: answer() + 0.05 }, { type: 'check' })
    expect(state.challenge.result).toBe('too-high')
    for (const kind of CHALLENGES) {
      expect(state.challenge.current.kind).toBe(kind)
      if (kind === 'rescue') {
        state = play(state, { type: 'answer', value: 0 }, { type: 'check' })
        expect(state.challenge.result).toBe('lost')
      }
      state = play(state, { type: 'answer', value: answer() }, { type: 'check' })
      expect(state.challenge.result).toBe('solved')
      expect(state.bench.rounds).toBeLessThanOrEqual(RESCUE_LINES)
      state = play(state, { type: 'nextChallenge' })
    }
    expect(state.finished).toBe(true)
    expect(play(state, { type: 'ending', step: 'found' }).ending).toBe('found')
    expect(play(state, { type: 'restart' })).toEqual(startNewton())
  })
})
