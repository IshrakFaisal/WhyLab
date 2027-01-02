import { describe, expect, it } from 'vitest'
import { LOOP_COIL, readLoop } from '../../simulations/kvl/loop'
import { APPLY, DISCOVER, EXPLORE, MEASURE, PREDICT } from '../stages'
import { CHALLENGES, checkLoop, checkMissing, makeChallenge, walkEnd } from './challenges'
import { canContinue, type KvlAction, kvlReducer, type KvlState, startKvl, unlockedIn } from './lesson'
import { firstImbalance, formatChange, type Sign, type Signs, totalOf } from './readings'

const run = (actions: KvlAction[], from: KvlState = startKvl()) => actions.reduce(kvlReducer, from)
const at = (stage: number) => run([{ type: 'go', stage }])
const bench = (changes: Partial<KvlState['bench']>): KvlAction => ({ type: 'bench', changes })
const walk = (...signs: (1 | -1)[]): KvlAction[] => signs.map((sign, part) => ({ type: 'sign', part, sign }))

it('asks for a hunch before the meter touches the gap, and keeps it afterwards', () => {
  expect(run([{ type: 'probe' }]).probed).toBe(false)
  const seen = run([{ type: 'hunch', hunch: 'none' }, { type: 'probe' }, { type: 'hunch', hunch: 'all' }])
  expect(seen).toMatchObject({ probed: true, hunch: 'none' })
  expect(canContinue(seen)).toBe(true)
  expect(run([bench({ closed: true })]).bench.closed).toBe(false)
})

it('notices when the voltage moves to the coils, and when one coil takes half', () => {
  const open = run([bench({ coils: [8, 4, 4] })], at(EXPLORE))
  expect(open.explored).toEqual({ moved: false, half: false })
  const closed = run([bench({ coils: [4, 4, 4] }), bench({ closed: true })], open)
  expect(closed.explored).toEqual({ moved: true, half: false })
  expect(run([bench({ coils: [4, 2, 2] })], closed).explored.half).toBe(true)
  expect(run([bench({ cells: 5, coils: [3, 7, 4] })], closed).explored.half).toBe(true)
})

it('needs a voltage for every coil, then fixes the prediction', () => {
  const predict = (coil: number, volts: number): KvlAction => ({ type: 'predict', coil, volts })
  expect(run([predict(0, 4), predict(1, 4), { type: 'lockPrediction' }], at(PREDICT)).prediction.locked).toBe(false)
  const locked = run([predict(0, 4), predict(1, 4), predict(2, 4), { type: 'lockPrediction' }, predict(0, 2)], at(PREDICT))
  expect(locked.prediction).toEqual({ volts: [4, 4, 4], locked: true })
})

it('measures the prediction first, and needs a second battery voltage', () => {
  let state = at(MEASURE)
  expect(run([{ type: 'record' }], state).readings).toHaveLength(0)
  expect(run([bench({ coils: [9, 9, 9] })], state).bench.coils).toEqual([1, 2, 3])
  state = run([bench({ closed: true }), { type: 'record' }, { type: 'record' }], state)
  expect(state.readings).toHaveLength(1)
  for (const first of [4, 5, 6]) state = run([bench({ coils: [first, 2, 3] }), { type: 'record' }], state)
  expect(canContinue(state)).toBe(false)
  expect(canContinue(run([bench({ cells: 4 }), { type: 'record' }], state))).toBe(true)
})

describe('discover', () => {
  it('accepts only the real walk, in either direction', () => {
    const { readings } = at(DISCOVER)
    const both: Sign[] = [1, -1]
    const all = both.flatMap((a) => both.flatMap((b) => both.flatMap((c) => both.map((d): Signs => [a, b, c, d]))))
    expect(all.filter((signs) => firstImbalance(signs, readings) === null)).toEqual([
      [1, -1, -1, -1],
      [-1, 1, 1, 1],
    ])
  })
  it('says how far from the start a wrong walk ends', () => {
    const state = run(walk(1, -1, -1, 1), at(DISCOVER))
    expect(state.balanced).toBe(false)
    expect(totalOf(state.signs, firstImbalance(state.signs, state.readings)!)).toBeCloseTo(12, 9)
  })
  it('turning round flips every sign and still balances', () => {
    const state = run([...walk(1, -1, -1, -1), { type: 'turnRound' }], at(DISCOVER))
    expect(state.signs).toEqual([-1, 1, 1, 1])
    expect(firstImbalance(state.signs, state.readings)).toBeNull()
  })
  it('writes changes with a sign', () => {
    expect([2, -4, 0].map(formatChange)).toEqual(['+2.00', '−4.00', '0'])
  })
})

describe('jobs', () => {
  it('starts with 9 V against 3 V and a 2 V coil, leaving 4 V', () => {
    const job = makeChallenge('missing', 0)
    if (job.kind !== 'missing') throw new Error('wrong kind')
    expect(job.answer).toBe(4)
    expect(checkMissing(job, 10)).toBe('too-high') // ignoring that the second battery is reversed
    expect(walkEnd(job, 10)).toBe(-6)
    expect(checkMissing(job, 4)).toBe('solved')
  })

  it('always makes jobs with exactly one answer that the controls can reach', () => {
    const coils = Array.from({ length: LOOP_COIL.max }, (_, i) => i + 1)
    for (const kind of CHALLENGES) {
      for (let seed = 0; seed < 300; seed += 1) {
        const job = makeChallenge(kind, seed)
        expect(makeChallenge(kind, seed)).toEqual(job)
        if (job.kind === 'missing') {
          expect(job.answer).toBeGreaterThanOrEqual(0.5)
          expect(job.answer).toBeLessThanOrEqual(16)
          expect(job.answer * 2).toBeCloseTo(Math.round(job.answer * 2), 9)
        } else if (job.kind === 'tap') {
          const solved = coils.filter((cm) => checkLoop(job, { cells: 8, coils: [...job.fixed, cm], closed: true }) === 'solved')
          expect(solved).toEqual([job.answer])
        } else {
          const { cells } = job.answer
          expect(checkLoop(job, { ...job.answer, closed: true })).toBe('solved')
          expect(readLoop({ ...job.answer, closed: true }).current).toBeCloseTo(job.current, 9)
          expect(checkLoop(job, { ...job.answer, cells: cells + 1, closed: true })).toBe('wrong-battery')
          const [a, b, c] = job.answer.coils
          expect(checkLoop(job, { cells, coils: [b, a, c], closed: true })).toBe('wrong-coils')
        }
      }
    }
  })

  it('rejects the right shares at the wrong current', () => {
    const job = makeChallenge('build', 0)
    if (job.kind !== 'build') throw new Error('wrong kind')
    expect(job).toMatchObject({ current: 1, drops: [2, 3, 4], answer: { cells: 6, coils: [2, 3, 4] } })
    expect(checkLoop(job, { cells: 6, coils: [4, 6, 8], closed: true })).toBe('wrong-coils')
  })

  it('plays through to the end and returns to the open switch', () => {
    let state = run([{ type: 'guess', volts: 4 }, { type: 'checkGuess' }, { type: 'nextChallenge' }], at(APPLY))
    expect(unlockedIn(state).coils).toEqual([false, false, true])
    state = run([bench({ coils: [1, 1, 3] }), bench({ closed: true }), { type: 'nextChallenge' }], state)
    state = run([bench({ cells: 6, coils: [2, 3, 4] }), bench({ closed: true }), { type: 'nextChallenge' }], state)
    expect(state.finished).toBe(true)
    expect(state.bench).toEqual({ cells: 8, coils: [4, 4, 4], closed: false })
  })
})
