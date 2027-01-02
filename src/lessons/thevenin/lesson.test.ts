import { describe, expect, it } from 'vitest'
import { HIDDEN_COIL, LOAD, readNetwork, readStandIn } from '../../simulations/thevenin/box'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT } from '../stages'
import { CHALLENGES, checkForetell, checkLoad, checkReplace, impliedCoil, makeChallenge } from './challenges'
import { BATTERY_OUT, canContinue, fittedStandIn, MATCH, startThevenin, type TheveninAction, theveninReducer, type TheveninState, unlockedIn } from './lesson'
import { builtVoltage, misses, standInOf } from './readings'

const run = (actions: TheveninAction[], from: TheveninState = startThevenin()) => actions.reduce(theveninReducer, from)
const at = (stage: number) => run([{ type: 'go', stage }])
const bench = (changes: Partial<TheveninState['bench']>): TheveninAction => ({ type: 'bench', changes })
const build = (cells: number, coil: number): TheveninAction => ({ type: 'build', changes: { cells, coil } })
const connect = bench({ closed: true })

it('asks for a hunch before connecting the boxes, and keeps it afterwards', () => {
  expect(run([{ type: 'compare' }]).compared).toBe(false)
  const seen = run([{ type: 'hunch', hunch: 'a' }, { type: 'compare' }, { type: 'hunch', hunch: 'same' }])
  expect(seen).toMatchObject({ compared: true, hunch: 'a', bench: { closed: true } })
  expect(canContinue(seen)).toBe(true)
  expect(run([connect]).bench.closed).toBe(false)
})

it('counts each new load once, and notices when nothing is connected', () => {
  let state = run([4, 5, 4, 6].map((load) => bench({ load })), at(EXPLORE))
  expect(state.explored).toEqual({ loads: [4, 5, 6], highest: false })
  state = run([bench({ closed: false }), bench({ load: 9 })], state)
  // A disconnected load tests nothing.
  expect(state.explored).toEqual({ loads: [4, 5, 6], highest: true })
  expect(canContinue(state)).toBe(false)
  expect(canContinue(run([connect], state))).toBe(true)
})

it('needs a voltage, then fixes the prediction', () => {
  expect(run([{ type: 'lockPrediction' }], at(PREDICT)).prediction.locked).toBe(false)
  const locked = run([{ type: 'predict', volts: 4 }, { type: 'lockPrediction' }, { type: 'predict', volts: 9 }], at(PREDICT))
  expect(locked.prediction).toEqual({ volts: 4, locked: true })
})

it('measures the prediction first, and needs a reading with nothing connected', () => {
  let state = run([bench({ load: 9 }), connect, { type: 'record' }, { type: 'record' }], at(MEASURE))
  expect(state.readings).toEqual([{ load: 4, voltage: expect.closeTo(6, 9), current: expect.closeTo(1.5, 9) }])
  for (const load of [2, 8, 12, 20]) state = run([bench({ load }), { type: 'record' }], state)
  expect(canContinue(state)).toBe(false)
  state = run([bench({ closed: false }), { type: 'record' }], state)
  expect(canContinue(state)).toBe(true)
  expect(state.readings.map((r) => r.load)).toEqual([null, 20, 12, 8, 4, 2])
})

describe('discover', () => {
  it('accepts exactly one battery and coil', () => {
    const { readings } = at(DISCOVER)
    const fits = []
    for (let cells = 0; cells <= 8; cells += 1)
      for (let coil = HIDDEN_COIL.min; coil <= HIDDEN_COIL.max; coil += 1) if (misses({ cells, coil }, readings).length === 0) fits.push({ cells, coil })
    expect(fits).toEqual([MATCH])
  })
  it('locks the box once it matches, and keeps it on the way back', () => {
    const wrong = run([build(8, 8)], at(DISCOVER))
    expect(wrong.matched).toBe(false)
    const right = run([build(8, 4), build(2, 2)], wrong)
    expect(right).toMatchObject({ matched: true, build: MATCH })
    expect(unlockedIn(right)).toEqual({ load: true, closed: true, build: false })
    expect(run([{ type: 'go', stage: MEASURE }, { type: 'go', stage: DISCOVER }], right)).toMatchObject({ matched: true, build: MATCH })
  })
  it('a battery that is right matches only the reading with nothing connected', () => {
    const { readings } = at(DISCOVER)
    expect(misses({ cells: 8, coil: 9 }, readings)).toHaveLength(readings.length - 1)
  })
})

it('disconnects the load where the explanation needs it, and opens tungsten with a light fit', () => {
  const state = run([{ type: 'reason', step: BATTERY_OUT }, connect], at(EXPLAIN))
  expect(state.bench.closed).toBe(false)
  expect(run([{ type: 'fit', fit: 'heavy' }, { type: 'reason', step: 99 }], state)).toMatchObject({ reason: 4, fit: 'light', bench: { closed: true } })
  expect(fittedStandIn('light').voltage).toBeCloseTo(12, 9)
  expect(fittedStandIn('heavy').voltage).toBeGreaterThan(18)
})

describe('jobs', () => {
  it('starts with a 9 V supply that gives 6 V to 6 Ω, and so 4.5 V to 3 Ω', () => {
    const job = makeChallenge('foretell', 0)
    if (job.kind !== 'foretell') throw new Error('wrong kind')
    expect(job).toMatchObject({ open: 9, tested: { load: 6, voltage: 6 }, load: 3, answer: 4.5 })
    expect(checkForetell(job, 3)).toBe('too-low') // halving the voltage with the load
    expect(impliedCoil(9, 6, 6)).toBeCloseTo(3, 12)
    expect(impliedCoil(9, 3, 3)).toBeCloseTo(6, 12)
    expect(impliedCoil(9, 3, 9)).toBeNull()
  })

  it('rejects adding up the hidden coils', () => {
    const job = makeChallenge('replace', 0)
    if (job.kind !== 'replace') throw new Error('wrong kind')
    expect(job.answer).toEqual({ cells: 4, coil: 2 })
    expect(checkReplace(job, { cells: 6, coil: 2 })).toBe('wrong-battery')
    expect(checkReplace(job, { cells: 4, coil: 9 })).toBe('wrong-coil')
  })

  it('always makes jobs with exactly one answer that the controls can reach', () => {
    const loads = Array.from({ length: LOAD.max }, (_, i) => i + 1)
    for (const kind of CHALLENGES) {
      for (let seed = 0; seed < 200; seed += 1) {
        const job = makeChallenge(kind, seed)
        expect(makeChallenge(kind, seed)).toEqual(job)
        if (job.kind === 'foretell') {
          expect(job.load).not.toBe(job.tested.load)
          expect(job.answer * 2).toBe(Math.round(job.answer * 2))
          const coil = impliedCoil(job.open, job.tested.load, job.tested.voltage)!
          expect(readStandIn({ voltage: job.open, resistance: coil }, job.load).voltage).toBeCloseTo(job.answer, 9)
        } else if (job.kind === 'replace') {
          expect(checkReplace(job, job.answer)).toBe('solved')
          expect(job.answer.cells).toBeLessThanOrEqual(8)
          expect(job.answer.coil).toBeLessThanOrEqual(HIDDEN_COIL.max)
          for (const load of [1, 7, 20]) expect(builtVoltage(job.answer, { load })).toBeCloseTo(readNetwork(job.box, load).voltage, 9)
        } else {
          expect(loads.filter((load) => checkLoad(job, load) === 'solved')).toEqual([job.answer])
        }
      }
    }
  })

  it('never opens a job already solved, and plays through to the unplugged boxes', () => {
    let state = run([{ type: 'guess', volts: 4.5 }, { type: 'checkGuess' }], at(APPLY))
    expect(state.bench).toEqual({ load: 3, closed: true })
    state = run([{ type: 'nextChallenge' }, connect], state)
    expect(state.challenge.result).toBe('wrong-battery')
    state = run([{ type: 'retry' }, build(4, 2), connect, { type: 'nextChallenge' }, connect], state)
    expect(state.challenge.result).toBe('too-high')
    state = run([{ type: 'retry' }, bench({ load: 6 }), connect, { type: 'nextChallenge' }], state)
    expect(state).toMatchObject({ finished: true, build: MATCH, bench: { closed: false } })
    for (let seed = 0; seed < 50; seed += 1) {
      const before = { ...state, finished: false, challenge: { ...state.challenge, index: 2, seed } }
      const fresh = run([{ type: 'newNumbers' }, connect], before)
      expect(fresh.challenge.result).not.toBe('solved')
    }
  })

  it('matches a build through the same model the bench uses', () => {
    expect(standInOf(MATCH)).toEqual({ voltage: 12, resistance: 4 })
  })
})
