import { describe, expect, it } from 'vitest'
import { benchView, canContinue, type LessonAction, type LessonState, lessonReducer, startLesson } from './lesson'

const run = (actions: LessonAction[], from: LessonState = startLesson()) => actions.reduce(lessonReducer, from)
const at = (stage: number) => run([{ type: 'go', stage }])
const bench = (changes: Partial<LessonState['bench']>): LessonAction => ({ type: 'bench', changes })
const record: LessonAction = { type: 'record' }

describe('wonder', () => {
  it('asks for a prediction before the switch can be closed', () => {
    expect(benchView(startLesson()).unlocked.closed).toBe(false)
    expect(run([bench({ closed: true })]).bench.closed).toBe(false)
    const guessed = run([{ type: 'hunch', hunch: 'long' }])
    expect(benchView(guessed).unlocked.closed).toBe(true)
    expect(canContinue(guessed)).toBe(false)
    expect(canContinue(run([bench({ closed: true })], guessed))).toBe(true)
  })

  it('does not let the prediction change after the result is seen', () => {
    const seen = run([{ type: 'hunch', hunch: 'long' }, bench({ closed: true }), { type: 'hunch', hunch: 'short' }])
    expect(seen.hunch).toBe('long')
  })
})

describe('explore', () => {
  it('needs the coil to glow, then go dark with the same number of cells', () => {
    let state = run([bench({ cells: 8 }), bench({ length: 4 })], at(1))
    expect(state.explored).toEqual({ glowed: true, darkened: false })
    state = run([bench({ cells: 1 })], state)
    expect(state.explored.darkened).toBe(false)
    state = run([bench({ cells: 8 }), bench({ length: 20 })], state)
    expect(state.explored.darkened).toBe(true)
    expect(canContinue(state)).toBe(true)
  })

  it('does not count opening the switch as making it dark', () => {
    const state = run([bench({ cells: 8 }), bench({ length: 4 }), bench({ closed: false })], at(1))
    expect(state.explored.darkened).toBe(false)
  })
})

describe('predict', () => {
  it('locks the bench, so the answer cannot be looked up', () => {
    const state = at(2)
    expect(benchView(state).unlocked).toEqual({})
    expect(run([bench({ cells: 8 })], state).bench.cells).toBe(4)
  })

  it('keeps predictions fixed once locked in', () => {
    const state = run(
      [
        { type: 'predict', current: 1.8 },
        { type: 'predict', longer: 'same' },
        { type: 'lockPrediction' },
        { type: 'predict', current: 1.2 },
      ],
      at(2),
    )
    expect(state.prediction).toEqual({ current: 1.8, longer: 'same', locked: true })
    expect(canContinue(state)).toBe(true)
  })

  it('needs both predictions', () => {
    expect(run([{ type: 'predict', current: 1 }, { type: 'lockPrediction' }], at(2)).prediction.locked).toBe(false)
  })
})

/** Every reading the measuring stage asks for. */
const measured = run(
  [
    ...[2, 4, 6, 8].flatMap((cells) => [bench({ cells }), record]),
    bench({ length: 20 }),
    ...[4, 6, 8].flatMap((cells) => [bench({ cells }), record]),
  ],
  at(3),
)

describe('measure', () => {
  it('holds the contact at 10 cm until the first set is complete', () => {
    const state = run([bench({ cells: 2 }), record, bench({ length: 5 })], at(3))
    expect(state.bench.length).toBe(10)
  })

  it('asks for 12 V in each set, so both predictions get tested', () => {
    const state = run([1, 2, 3, 4].flatMap((cells) => [bench({ cells }), record]), at(3))
    expect(benchView(state).unlocked.length).toBe(false)
    expect(canContinue(measured)).toBe(true)
  })

  it('ignores a recording with no current', () => {
    expect(run([bench({ cells: 0 }), record], at(3)).readings).toEqual([])
  })
})

describe('discover', () => {
  it('only reveals ohms after the steady ratio is found, and the rule after it passes', () => {
    let state = run([{ type: 'go', stage: 4 }], measured)
    expect(benchView(state).showOhms).toBe(false)
    state = run([{ type: 'combine', operator: '*' }], state)
    expect(state.ratioFound).toBe(false)
    state = run([{ type: 'combine', operator: '/' }], state)
    expect(state.ratioFound).toBe(true)
    expect(benchView(state).showOhms).toBe(true)
    expect(canContinue(state)).toBe(false)
    state = run([{ type: 'testRule', rule: 'I+R' }], state)
    expect(state.rule?.mismatch).not.toBeNull()
    expect(canContinue(state)).toBe(false)
    state = run([{ type: 'testRule', rule: 'R*I' }], state)
    expect(state.rule?.mismatch).toBeNull()
    expect(canContinue(state)).toBe(true)
  })

  it('gives students who skipped measuring a set of readings to work with', () => {
    expect(at(4).readings.length).toBe(7)
  })
})

describe('apply', () => {
  it('checks the answer when the switch closes and locks the bench until they try again', () => {
    let state = run([bench({ length: 5 }), bench({ closed: true })], at(6))
    expect(state.challenge.result).toEqual({ outcome: 'too-high', current: 1.8 })
    expect(run([bench({ length: 6 })], state).bench.length).toBe(5)
    state = run([{ type: 'retry' }, bench({ length: 6 }), bench({ closed: true })], state)
    expect(state.challenge.result?.outcome).toBe('solved')
  })

  it('opens the circuit again when the fuse blows', () => {
    const fuse = run(
      [
        bench({ length: 6 }),
        bench({ closed: true }),
        { type: 'nextChallenge' },
        bench({ cells: 4 }),
        bench({ closed: true }),
        { type: 'nextChallenge' },
        bench({ length: 3 }),
        bench({ closed: true }),
      ],
      at(6),
    )
    expect(fuse.challenge.result).toEqual({ outcome: 'blown', current: 3.5 })
    expect(fuse.bench.closed).toBe(false)
    const done = run([{ type: 'retry' }, bench({ length: 3.5 }), bench({ closed: true }), { type: 'nextChallenge' }], fuse)
    expect(done.finished).toBe(true)
  })

  it('cannot move on from an unsolved challenge', () => {
    expect(run([{ type: 'nextChallenge' }], at(6)).challenge.index).toBe(0)
  })
})
