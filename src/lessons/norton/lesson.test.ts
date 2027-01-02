import { describe, expect, it } from 'vitest'
import { LOAD_FROM_WIRE, readSteady, SOURCE } from '../../simulations/norton/box'
import { HIDDEN_COIL, readNetwork, readStandIn } from '../../simulations/thevenin/box'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { standInOf } from '../thevenin/readings'
import { CHALLENGES, checkFuse, checkReplace, checkShare, makeChallenge } from './challenges'
import { canContinue, MATCH, type NortonAction, nortonReducer, type NortonState, SOURCES_OFF, startNorton, unlockedIn } from './lesson'
import { misses } from './readings'

const run = (actions: NortonAction[], from: NortonState = startNorton()) => actions.reduce(nortonReducer, from)
const at = (stage: number) => run([{ type: 'go', stage }])
const bench = (changes: Partial<NortonState['bench']>): NortonAction => ({ type: 'bench', changes })
const build = (amps: number, coil: number): NortonAction => ({ type: 'build', changes: { amps, coil } })
const connect = bench({ closed: true })

it('asks for a hunch before joining the terminals, and keeps both on the way back', () => {
  expect(run([{ type: 'join' }]).joined).toBe(false)
  const seen = run([{ type: 'hunch', hunch: 'same' }, { type: 'join' }, { type: 'hunch', hunch: 'more' }])
  expect(seen).toMatchObject({ joined: true, hunch: 'same', bench: { load: 0, closed: true } })
  expect(canContinue(seen)).toBe(true)
  expect(run([connect]).bench.closed).toBe(false)
  expect(run([{ type: 'go', stage: EXPLORE }, { type: 'go', stage: WONDER }], seen).bench.closed).toBe(true)
})

it('counts each new load once, and notices the load that halves the current', () => {
  let state = run([5, 6, 5, 0].map((load) => bench({ load })), at(EXPLORE))
  expect(state.explored).toEqual({ loads: [5, 6], halved: false })
  state = run([bench({ closed: false }), bench({ load: 4 })], state)
  // A disconnected load tests nothing.
  expect(state.explored).toEqual({ loads: [5, 6], halved: false })
  state = run([connect], state)
  expect(state.explored).toEqual({ loads: [5, 6, 4], halved: true })
  expect(canContinue(state)).toBe(false)
  expect(canContinue(run([bench({ load: 20 })], state))).toBe(true)
})

it('needs a current, then fixes the prediction', () => {
  expect(run([{ type: 'lockPrediction' }], at(PREDICT)).prediction.locked).toBe(false)
  expect(run([{ type: 'predict', amps: 0.75 }, { type: 'lockPrediction' }, { type: 'predict', amps: 2 }], at(PREDICT)).prediction).toEqual({ amps: 0.75, locked: true })
})

it('measures the prediction first, and needs a reading with plain wire', () => {
  let state = run([bench({ load: 9 }), connect, { type: 'record' }, { type: 'record' }], at(MEASURE))
  expect(state.readings).toEqual([{ load: 8, voltage: expect.closeTo(8, 9), current: expect.closeTo(1, 9) }])
  for (const load of [2, 4, 12, 20]) state = run([bench({ load }), { type: 'record' }], state)
  expect(canContinue(state)).toBe(false)
  state = run([bench({ load: 0 }), { type: 'record' }], state)
  expect(canContinue(state)).toBe(true)
  state = run([bench({ closed: false }), { type: 'record' }], state)
  expect(state.readings.map((r) => r.load)).toEqual([0, 2, 4, 8, 12, 20, null])
})

describe('discover', () => {
  it('accepts exactly one source and coil, whatever was measured', () => {
    for (const { readings } of [at(DISCOVER), run([bench({ closed: false }), { type: 'record' }], at(DISCOVER))]) {
      const fits = []
      for (let amps = SOURCE.min; amps <= SOURCE.max; amps += SOURCE.step)
        for (let coil = HIDDEN_COIL.min; coil <= HIDDEN_COIL.max; coil += 1) if (misses({ amps, coil }, readings).length === 0) fits.push({ amps, coil })
      expect(fits).toEqual([MATCH])
    }
  })
  it('a source that is right matches only the reading with plain wire', () => {
    const { readings } = at(DISCOVER)
    expect(misses({ amps: 3, coil: 9 }, readings)).toHaveLength(readings.length - 1)
    expect(misses({ amps: 1, coil: 4 }, readings)[0]!.load).toBe(0)
  })
  it('locks the box once it matches, and keeps it on the way back', () => {
    const right = run([build(3, 4), build(2, 2)], at(DISCOVER))
    expect(right).toMatchObject({ matched: true, build: MATCH })
    expect(unlockedIn(right)).toEqual({ load: true, closed: true, build: false })
    expect(run([{ type: 'go', stage: MEASURE }, { type: 'go', stage: DISCOVER }], right)).toMatchObject({ matched: true, build: MATCH })
  })
})

it('sets the bench for each step of the explanation', () => {
  expect(at(EXPLAIN).bench).toEqual({ load: 0, closed: true })
  const off = run([{ type: 'reason', step: SOURCES_OFF }, connect], at(EXPLAIN))
  expect(off.bench.closed).toBe(false)
  expect(run([{ type: 'reason', step: 99 }], off)).toMatchObject({ reason: 4, bench: { load: 4, closed: true } })
})

describe('jobs', () => {
  it('starts with a 7.5 V supply that gives 2 Ω 3 V, and so plain wire 2.5 A', () => {
    const job = makeChallenge('fuse', 0)
    if (job.kind !== 'fuse') throw new Error('wrong kind')
    expect(job).toMatchObject({ open: 7.5, tested: { load: 2, voltage: 3, current: 1.5 }, answer: 2.5 })
    expect(checkFuse(job, 1.5)).toBe('too-low')
    expect(checkFuse(job, 4)).toBe('too-high')
  })

  it('rejects the current already flowing, and adding up the coils', () => {
    const job = makeChallenge('replace', 0)
    if (job.kind !== 'replace') throw new Error('wrong kind')
    expect(readNetwork(job.box, null).source).toBeCloseTo(1, 12)
    expect(checkReplace(job, { amps: 1, coil: 2 })).toBe('wrong-source')
    expect(checkReplace(job, { amps: 1.5, coil: 9 })).toBe('wrong-coil')
  })

  it('always makes jobs with exactly one answer that the controls can reach', () => {
    const loads = Array.from({ length: LOAD_FROM_WIRE.max + 1 }, (_, i) => i)
    for (const kind of CHALLENGES) {
      for (let seed = 0; seed < 200; seed += 1) {
        const job = makeChallenge(kind, seed)
        expect(makeChallenge(kind, seed)).toEqual(job)
        if (job.kind === 'fuse') {
          expect(readStandIn(standInOf(job.hidden), 0).current).toBeCloseTo(job.answer, 9)
          expect(job.answer).toBeLessThanOrEqual(SOURCE.max)
          expect(job.answer).toBeGreaterThan(job.tested.current)
          // The two readings alone give the answer.
          expect(job.open / ((job.open - job.tested.voltage) / job.tested.current)).toBeCloseTo(job.answer, 9)
        } else if (job.kind === 'replace') {
          expect(checkReplace(job, job.answer)).toBe('solved')
          expect(job.answer.amps).toBeLessThanOrEqual(SOURCE.max)
          expect(job.answer.coil).toBeLessThanOrEqual(HIDDEN_COIL.max)
          for (const load of [0, 1, 7, 20]) expect(readSteady(job.answer, load).voltage).toBeCloseTo(readNetwork(job.box, load).voltage, 9)
        } else {
          expect(loads.filter((load) => checkShare(job, load) === 'solved')).toEqual([job.answer])
        }
      }
    }
  })

  it('never opens a job already solved, and plays through to the three boxes', () => {
    let state = run([{ type: 'guess', amps: 2.5 }, { type: 'checkGuess' }], at(APPLY))
    expect(state.bench).toEqual({ load: 0, closed: true })
    state = run([{ type: 'nextChallenge' }, connect], state)
    expect(state.challenge.result).toBe('wrong-source')
    state = run([{ type: 'retry' }, build(1.5, 2), connect, { type: 'nextChallenge' }, connect], state)
    expect(state.challenge.result).toBe('too-low')
    state = run([{ type: 'retry' }, bench({ load: 3 }), connect, { type: 'nextChallenge' }], state)
    expect(state).toMatchObject({ finished: true, build: MATCH, bench: { load: 0, closed: false } })
    // The switch still works at the end, without judging a job.
    expect(run([connect, bench({ load: 9 })], state)).toMatchObject({ bench: { load: 0, closed: true }, challenge: { result: 'solved' } })
    for (let seed = 0; seed < 50; seed += 1) {
      const before = { ...state, finished: false, challenge: { ...state.challenge, index: 2, seed } }
      expect(run([{ type: 'newNumbers' }, connect], before).challenge.result).not.toBe('solved')
    }
  })
})
