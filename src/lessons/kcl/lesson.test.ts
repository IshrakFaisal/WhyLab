import { describe, expect, it } from 'vitest'
import { APPLY, DISCOVER, EXPLORE, MEASURE, PREDICT } from '../stages'
import { checkCoils, checkMissing, CHALLENGES, makeChallenge, missingTotals } from './challenges'
import { canContinue, type KclAction, kclReducer, type KclState, kclView, startKcl } from './lesson'
import { firstImbalance, type Sign, totalOf } from './readings'

const run = (actions: KclAction[], from: KclState = startKcl()) => actions.reduce(kclReducer, from)
const at = (stage: number) => run([{ type: 'go', stage }])
const bench = (changes: Partial<KclState['bench']>): KclAction => ({ type: 'bench', changes })
const record: KclAction = { type: 'record' }

describe('wonder', () => {
  it('asks for a hunch before the second coil can join, and keeps it afterwards', () => {
    expect(run([bench({ joined: true })]).bench.joined).toBe(false)
    const seen = run([{ type: 'hunch', hunch: 'dims' }, bench({ joined: true }), { type: 'hunch', hunch: 'same' }])
    expect(seen.bench.joined).toBe(true)
    expect(seen.hunch).toBe('dims')
    expect(canContinue(seen)).toBe(true)
  })
})

describe('explore', () => {
  it('notices a 2 to 1 split, whichever branch has more', () => {
    expect(run([bench({ second: 20 })], at(EXPLORE)).explored.doubled).toBe(true)
    expect(run([bench({ second: 5 })], at(EXPLORE)).explored.doubled).toBe(true)
    expect(run([bench({ second: 12 })], at(EXPLORE)).explored.doubled).toBe(false)
  })

  it('counts a 2 A rise only when branch 2 alone made it', () => {
    expect(run([bench({ second: 3.5 })], at(EXPLORE)).explored.raised).toBe(true)
    expect(run([bench({ first: 3.5 })], at(EXPLORE)).explored.raised).toBe(false)
    expect(run([bench({ closed: false }), bench({ closed: true })], at(EXPLORE)).explored.raised).toBe(false)
  })
})

describe('predict and measure', () => {
  it('keeps the circuit off and locked while predicting, so nothing gives the answer away', () => {
    const state = run([bench({ closed: true })], at(PREDICT))
    expect(state.bench.closed).toBe(false)
  })

  it('needs every part of the prediction, then fixes it', () => {
    expect(run([{ type: 'lockPrediction' }], at(PREDICT)).prediction.locked).toBe(false)
    const locked = run(
      [{ type: 'predict', first: 0.9 }, { type: 'predict', afterwards: 'less' }, { type: 'lockPrediction' }, { type: 'predict', first: 1.2 }],
      at(PREDICT),
    )
    expect(locked.prediction).toMatchObject({ first: 0.9, afterwards: 'less', locked: true })
  })

  it('measures the predicted setting first, then frees the coils', () => {
    const start = at(MEASURE)
    expect(run([record], start).readings).toHaveLength(0)
    expect(run([bench({ second: 5 })], start).bench.second).toBe(20)
    let state = run([bench({ closed: true }), record, record], start)
    expect(state.readings).toHaveLength(1)
    state = run([bench({ second: 5 }), record, bench({ second: 8 }), record, bench({ first: 4 }), record], state)
    expect(canContinue(state)).toBe(true)
  })
})

describe('discover', () => {
  it('accepts only main = branch 1 + branch 2, written either way round', () => {
    const { readings } = at(DISCOVER)
    const signs: Sign[] = [1, -1, 0]
    const balanced = signs.flatMap((main) =>
      signs.flatMap((first) => signs.map((second) => ({ main, first, second }))).filter((s) => firstImbalance(s, readings) === null),
    )
    expect(balanced).toEqual([
      { main: 1, first: -1, second: -1 },
      { main: -1, first: 1, second: 1 },
      { main: 0, first: 0, second: 0 },
    ])
    expect(at(DISCOVER).balanced).toBe(false)
    expect(run([{ type: 'sign', signs: { main: 0 } }], at(DISCOVER)).balanced).toBe(false)
    expect(run([{ type: 'sign', signs: { main: 1, first: -1, second: -1 } }], at(DISCOVER)).balanced).toBe(true)
  })

  it('shows what a wrong choice of signs leaves over', () => {
    const wrong = { main: 1, first: -1, second: 0 } as const
    const reading = firstImbalance(wrong, at(DISCOVER).readings)!
    expect(totalOf(wrong, reading)).toBeCloseTo(0.6, 9)
  })
})

describe('jobs', () => {
  it('starts with 3 A + 2 A in, 4 A out, so 1 A leaves', () => {
    const job = makeChallenge('missing', 0)
    if (job.kind !== 'missing') throw new Error('wrong kind')
    expect(job.answer).toEqual({ direction: 'out', current: 1 })
    expect(checkMissing(job, { direction: 'in', current: 1 })).toBe('wrong-way')
    expect(checkMissing(job, { direction: 'out', current: 1.5 })).toBe('too-high')
    expect(checkMissing(job, { direction: 'out', current: 0.5 })).toBe('too-low')
    expect(checkMissing(job, job.answer)).toBe('solved')
  })

  it('always makes jobs that can be solved exactly', () => {
    for (const kind of CHALLENGES) {
      for (let seed = 0; seed < 300; seed += 1) {
        const job = makeChallenge(kind, seed)
        expect(makeChallenge(kind, seed)).toEqual(job)
        if (job.kind === 'missing') {
          const { arriving, leaving } = missingTotals(job, job.answer)
          expect(arriving).toBeCloseTo(leaving, 9)
          expect(job.answer.current).toBeGreaterThanOrEqual(0.1)
          expect(job.answer.current).toBeLessThanOrEqual(6)
        } else if (job.kind === 'fuse') {
          expect(checkCoils(job, job.first, job.answer)).toBe('solved')
          expect(checkCoils(job, job.first, job.answer - 0.5)).toBe('blown')
          expect(checkCoils(job, job.first, job.answer + 0.5)).toBe('too-low')
        } else {
          expect(checkCoils(job, job.answer.first, job.answer.second)).toBe('solved')
          // The same total, split the wrong way round.
          expect(checkCoils(job, job.answer.second, job.answer.first)).toBe('wrong-split')
        }
      }
    }
  })

  it('plays through to the end and returns to the opening circuit', () => {
    let state = run([{ type: 'guess', guess: { direction: 'out', current: 1 } }, { type: 'checkGuess' }, { type: 'nextChallenge' }], at(APPLY))
    expect(kclView(state).unlocked).toMatchObject({ second: true, first: false })
    state = run([bench({ second: 5 }), bench({ closed: true })], state)
    expect(state.challenge.result).toBe('blown')
    expect(state.bench.closed).toBe(false)
    state = run([{ type: 'retry' }, bench({ second: 6 }), bench({ closed: true }), { type: 'nextChallenge' }], state)
    state = run([bench({ first: 6 }), bench({ second: 12 }), bench({ closed: true }), { type: 'nextChallenge' }], state)
    expect(state.finished).toBe(true)
    expect(state.bench).toMatchObject({ first: 4, second: 4, joined: true, closed: true })
  })
})
