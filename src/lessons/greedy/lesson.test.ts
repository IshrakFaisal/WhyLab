import { describe, expect, it } from 'vitest'
import { firstWaste, fewestCoins, largestFirst, nests } from '../../engine/change/change'
import { isSafe, MACHINES } from '../../simulations/greedy/tills'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT } from '../stages'
import { makeChallenge, MAX_ANSWER } from './challenges'
import { beatAnother, beatSix, canContinue, caught, CLUMSY, droppable, type GreedyAction, greedyReducer, type GreedyState, LAST_REASON, startGreedy, sum } from './lesson'
import { type Piece, PIECES, troubleWith } from './method'

const play = (state: GreedyState, ...actions: GreedyAction[]) => actions.reduce(greedyReducer, state)
const at = (stage: number, changes: Partial<GreedyState> = {}): GreedyState => ({ ...startGreedy(), ...changes, stage, furthest: stage })
const drop = (...coins: number[]): GreedyAction[] => coins.map((coin) => ({ type: 'drop', coin }))

describe('the coin lesson', () => {
  it('keeps the first hunch and the first prediction', () => {
    const wondering = play(startGreedy(), { type: 'hunch', hunch: 'always' }, { type: 'hunch', hunch: 'never' })
    expect(wondering.hunch).toBe('always')
    expect(canContinue(wondering)).toBe(true)
    const predicted = play(at(PREDICT), { type: 'predict', machine: 'A' }, { type: 'predict', machine: 'C' })
    expect(predicted.prediction).toBe('A')
    expect(canContinue(predicted)).toBe(true)
  })

  it('drops only coins that still fit', () => {
    const state = play(at(EXPLORE), ...drop(3))
    expect(droppable(state)).toEqual([1, 3])
    expect(play(state, ...drop(4))).toBe(state)
    expect(play(state, { type: 'takeBack' }).paid).toEqual([])
    expect(play(startGreedy(), ...drop(3)).paid).toEqual([])
  })

  it('needs 6 beaten, and one more amount', () => {
    const level = play(at(EXPLORE), ...drop(4, 1, 1))
    expect(beatSix(level)).toBe(false)
    const six = play(level, { type: 'empty' }, ...drop(3, 3))
    expect([beatSix(six), beatAnother(six), canContinue(six)]).toEqual([true, false, false])
    const ten = play(six, { type: 'amount', amount: 10 }, ...drop(4, 3, 3))
    expect(canContinue(ten)).toBe(true)
    expect(ten.beaten).toEqual([6, 10])
  })

  it('knows a machine once it wastes a coin or passes everything', () => {
    const one = play(at(MEASURE), { type: 'try', amount: 5 }, { type: 'try', amount: 12 }, { type: 'try', amount: 5 })
    expect(one.trials.A).toEqual({ at: 5, tried: [5, 12] })
    expect(caught(one, 'A')).toEqual([12])
    const two = play(one, { type: 'machine', machine: 'B' }, { type: 'tryAll' })
    expect(two.trials.B.at).toBe(10)
    expect(canContinue(two)).toBe(false)
    const three = play(two, { type: 'machine', machine: 'C' }, { type: 'tryAll' })
    expect(caught(three, 'C')).toEqual([])
    expect(canContinue(three)).toBe(true)
  })

  it('accepts only the rule that holds', () => {
    expect(play(at(DISCOVER), { type: 'testRule' }).verdict).toBeNull()
    const wrong = play(at(DISCOVER), { type: 'rule', changes: { method: 'largest', scope: 'double' } }, { type: 'testRule' })
    expect(wrong.verdict?.failure).toMatchObject({ till: [1, 4, 9], amount: 12 })
    const right = play(wrong, { type: 'rule', changes: { scope: 'nested' } }, { type: 'testRule' })
    expect(right.found).toBe(true)
    expect(play(right, { type: 'rule', changes: { scope: 'any' } })).toBe(right)
  })

  it('trades a clumsy payment up to the largest-first one', () => {
    let state = at(EXPLAIN)
    for (let i = 0; i < 9; i += 1) state = play(state, { type: 'trade' })
    expect(state.pile).toEqual(largestFirst(MACHINES.C, sum(CLUMSY)).coins)
    expect(play(state, { type: 'mess' }).pile).toBe(CLUMSY)
    expect(canContinue(play(state, { type: 'reason', step: 99 }))).toBe(true)
    expect(play(state, { type: 'reason', step: 99 }).reason).toBe(LAST_REASON)
  })

  it('runs through three jobs to the ending, and back to the start', () => {
    let state = play(at(EXPLAIN), { type: 'go', stage: APPLY })
    const pay = state.challenge.current
    if (pay.kind !== 'pay') throw new Error('expected a paying job')
    const ones = play(state, ...drop(...Array<number>(pay.amount).fill(1)))
    expect(ones.challenge.result).toBe('wrong')
    state = play(ones, { type: 'nextChallenge' })
    expect(state.challenge.index).toBe(0)
    state = play(state, { type: 'empty' }, ...drop(...fewestCoins(pay.till, pay.amount)!))
    expect(state.challenge.result).toBe('solved')

    state = play(state, { type: 'nextChallenge' }, { type: 'answer', value: 1 }, { type: 'check' })
    expect(state.challenge.result).toBe('wrong')
    const job = state.challenge.current
    state = play(state, { type: 'answer', value: firstWaste(job.till)! }, { type: 'check' }, { type: 'nextChallenge' })
    expect(play(state, { type: 'check' }).challenge.result).toBe('wrong')
    const mint = state.challenge.current
    state = play(state, { type: 'answer', value: mint.till[1]! * 2 }, { type: 'check' }, { type: 'nextChallenge' })
    expect(state).toMatchObject({ finished: true, ending: 'solved' })
    state = play(state, { type: 'ending', step: 'found' }, { type: 'play', changes: { till: 'british', amount: 48 } })
    expect(state.play).toEqual({ till: 'british', amount: 48 })
    expect(play(state, { type: 'go', stage: EXPLORE })).toMatchObject({ finished: false, ending: 'solved', stage: EXPLORE })
    expect(play(state, { type: 'restart' })).toEqual(startGreedy())
  })
})

describe('jobs', () => {
  it('can always be solved, for any numbers', () => {
    for (let seed = 0; seed < 150; seed += 1) {
      const pay = makeChallenge('pay', seed)
      if (pay.kind !== 'pay') throw new Error('wrong kind')
      expect(nests(pay.till)).toBe(true)
      expect(largestFirst(pay.till, pay.amount).coins).toHaveLength(pay.fewest)
      const broken = makeChallenge('break', seed)
      expect(firstWaste(broken.till)).toBeLessThanOrEqual(MAX_ANSWER)
      const mint = makeChallenge('mint', seed)
      expect(isSafe([...mint.till, mint.till[1]! * 2])).toBe(true)
      expect(isSafe([...mint.till, mint.till[1]! + 1])).toBe(false)
      expect(mint.till[1]! * 2).toBeLessThanOrEqual(MAX_ANSWER)
    }
  })
})

describe('writing the method down', () => {
  it('accepts the right three steps and nothing else', () => {
    const all = Object.keys(PIECES) as Piece[]
    const rounds = all.flatMap((a) => all.flatMap((b) => all.map((c) => [a, b, c]))).filter((steps) => new Set(steps).size === 3)
    expect(rounds.filter((steps) => troubleWith(steps) === null)).toEqual([
      ['largest', 'pay', 'rest'],
      ['largest', 'rest', 'pay'],
    ])
  })

  it('shows what goes wrong', () => {
    expect(troubleWith(['pay', 'largest', 'rest'])).toEqual({ kind: 'no-coin' })
    expect(troubleWith(['largest', 'rest', 'full'])).toEqual({ kind: 'never-pays' })
    expect(troubleWith(['largest', 'pay', 'full'])).toEqual({ kind: 'never-ends', amount: 2, paid: [1, 1, 1, 1] })
    expect(troubleWith(['smallest', 'pay', 'rest'])).toEqual({ kind: 'long', amount: 3, paid: [1, 1, 1], best: [3] })
  })
})
