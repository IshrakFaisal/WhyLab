import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Ending } from '../../components/ending/Ending'
import { CONCEPTS, type ConceptId } from '../../concepts/concepts'
import { saveFinished } from '../../utils/progress'
import { kclReducer, kclView, startKcl } from '../kcl/lesson'
import { kvlReducer, startKvl, unlockedIn as kvlUnlocked } from '../kvl/lesson'
import { nortonReducer, startNorton, unlockedIn as nortonUnlocked } from '../norton/lesson'
import { benchView, lessonReducer, startLesson } from '../ohms-law/lesson'
import { startThevenin, theveninReducer, unlockedIn as theveninUnlocked } from '../thevenin/lesson'
import { addQuantity, addSign, type Draft, emptyDraft, firstMiss, isComplete, nextAfter, OPERATORS, type Sign } from './ending'
import { type FormulaId, LAWS } from './laws'

const build = (...pieces: string[]): Draft => {
  const size = (pieces.length + 1) / 2
  return pieces.reduce((draft, piece, i) => (i % 2 ? addSign(draft, piece as Sign) : addQuantity(draft, piece)), emptyDraft(size))
}

/** Every law the pieces can spell. */
function everyDraft(symbols: readonly string[]): Draft[] {
  const orders = (left: readonly string[]): string[][] => (left.length ? left.flatMap((s) => orders(left.filter((o) => o !== s)).map((rest) => [s, ...rest])) : [[]])
  const signs = symbols.slice(1).reduce<Sign[][]>((sets) => sets.flatMap((set) => OPERATORS.map(({ sign }) => [...set, sign])), [[]])
  return orders(symbols).flatMap((quantities) => signs.map((set) => ({ quantities, signs: set })))
}
const spell = ({ quantities, signs }: Draft) => quantities.map((q, i) => (i ? `${signs[i - 1]}${q}` : q)).join('')

/** Every way to write each law. Nothing else may be accepted. */
const RIGHT: Record<FormulaId, string[]> = {
  'ohms-law': ['I×R', 'R×I'],
  kcl: ['I1+I2', 'I2+I1'],
  kvl: ['V1+V2+V3', 'V1+V3+V2', 'V2+V1+V3', 'V2+V3+V1', 'V3+V1+V2', 'V3+V2+V1'],
  thevenin: ['Vth−I×Rth', 'Vth−Rth×I'],
  norton: ['IN−V÷RN'],
  'newton-raphson': ['x−f÷s'],
  momentum: [
    ...['m1×v1', 'v1×m1'].flatMap((one) => ['m2×v2', 'v2×m2'].flatMap((two) => [`${one}+${two}`, `${two}+${one}`])),
  ],
}

beforeEach(() => localStorage.clear())

describe.each(Object.keys(LAWS) as FormulaId[])('writing down the law of %s', (id) => {
  const { quantities, cases } = LAWS[id]

  it('accepts every correct order and nothing else', () => {
    const accepted = everyDraft(quantities.map(({ symbol }) => symbol)).filter((draft) => firstMiss(draft, cases) === null)
    expect(accepted.map(spell).sort()).toEqual([...RIGHT[id]].sort())
  })
})

describe('building a law from pieces', () => {
  it('shows the figures a wrong law gets wrong', () => {
    expect(firstMiss(build('I', '÷', 'R'), LAWS['ohms-law'].cases)).toMatchObject({ gives: 0.75, at: { given: '3 A through 4 Ω', result: 12 } })
    expect(firstMiss(build('V1', '+', 'V2', '−', 'V3'), LAWS.kvl.cases)).toMatchObject({ gives: 0, at: { given: 'coils that take 2, 4, 6 V', result: 12 } })
    expect(firstMiss(build('Vth', '+', 'I', '×', 'Rth'), LAWS.thevenin.cases)).toMatchObject({ gives: 16, at: { given: '8 Ω connected and 1 A flowing', result: 8 } })
  })

  it('uses each quantity once and ignores pieces when nothing is empty', () => {
    const once = addQuantity(addQuantity(emptyDraft(2), 'I'), 'I')
    expect(once.quantities).toEqual(['I', null])
    const full = build('I', '×', 'R')
    expect(isComplete(once)).toBe(false)
    expect(isComplete(full)).toBe(true)
    expect(addSign(full, '+')).toEqual(full)
  })

  it('checks momentum against what the carts carried after the crash', () => {
    expect(firstMiss(build('m1', '×', 'v1', '−', 'm2', '×', 'v2'), LAWS.momentum.cases)).toMatchObject({ gives: 5, at: { given: '1 kg at 3 m/s and 2 kg at −1 m/s before a crash' } })
    expect(LAWS.momentum.cases[0]!.result).toBeCloseTo(1, 12)
  })

  it('says where the line really landed', () => {
    expect(firstMiss(build('x', '−', 's', '÷', 'f'), LAWS['newton-raphson'].cases)).toMatchObject({ gives: 0, at: { given: 'a guess of 2, height 2 and slope 4', result: 1.5 } })
  })

  it('reports a law that has no answer', () => {
    expect(firstMiss(build('I', '÷', 'R'), [{ values: { I: 1, R: 0 }, given: '', result: 0 }])).toMatchObject({ gives: null })
  })
})

describe('the way onwards', () => {
  it('leads to the next puzzle, and from the last to one not found yet', () => {
    expect(CONCEPTS.slice(0, 7).map(({ id }) => nextAfter(id))).toEqual(['kcl', 'kvl', 'thevenin', 'norton', 'dijkstra', 'momentum', 'newton-raphson'])
    saveFinished('ohms-law')
    expect(nextAfter('newton-raphson')).toBe('kcl')
    for (const { id } of CONCEPTS) saveFinished(id)
    expect(nextAfter('newton-raphson')).toBeNull()
  })
})

describe('the ending', () => {
  const open = (concept: ConceptId, step: 'solved' | 'write' | 'found') => {
    const onStep = vi.fn()
    render(<Ending concept={concept} step={step} onStep={onStep} onRestart={vi.fn()} live="live numbers">the answer</Ending>)
    return onStep
  }
  const piece = (name: string) => within(screen.getByRole('group', { name: 'Pieces' })).getByRole('button', { name })

  it('tests a law as soon as it is complete, and lets pieces be swapped', async () => {
    const user = userEvent.setup()
    const onStep = open('ohms-law', 'write')
    for (const name of ['current', 'divided by', 'resistance']) await user.click(piece(name))
    expect(screen.getByText('Not yet.').parentElement).toHaveTextContent('With 3 A through 4 Ω, this gives 0.75 V. The meter read 12 V.')
    expect(screen.getByRole('button', { name: 'See its name' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Take out divided by' }))
    await user.click(piece('times'))
    expect(screen.getByText('That’s it.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'See its name' }))
    expect(onStep).toHaveBeenCalledWith('found')
  })

  it('can be skipped', async () => {
    const onStep = open('kcl', 'write')
    await userEvent.click(screen.getByRole('button', { name: 'Skip this step' }))
    expect(onStep).toHaveBeenCalledWith('found')
  })

  it('leads from a found law to the next puzzle', () => {
    open('kcl', 'found')
    expect(screen.getByText('Law 2 of 8')).toBeInTheDocument()
    expect(screen.getByText('live numbers')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to puzzle 3' })).toHaveAttribute('href', '#/kvl')
    expect(screen.getByRole('link', { name: 'Puzzle 2: A second coil joins in, found' })).toHaveAttribute('aria-current', 'page')
  })

  it('leads back to the map when every law is found', () => {
    for (const { id } of CONCEPTS) saveFinished(id)
    open('newton-raphson', 'found')
    expect(screen.getByRole('heading', { name: 'You have solved every puzzle' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Go to puzzle/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the map' })).toHaveAttribute('href', '#/')
  })
})

describe('the bench at the end of a lesson', () => {
  it('runs free once the law is found, without checking jobs again', () => {
    const found = { type: 'ending', step: 'found' } as const
    const ohm = lessonReducer({ ...startLesson(), stage: 6, finished: true }, found)
    expect(benchView(ohm).unlocked).toEqual({ cells: true, length: true })
    expect(lessonReducer(ohm, { type: 'bench', changes: { length: 12 } })).toMatchObject({ bench: { length: 12, closed: true }, challenge: { result: null } })
    const kcl = kclReducer({ ...startKcl(), stage: 6, finished: true }, found)
    expect(kclView(kcl).unlocked).toEqual({ first: true, second: true })
    expect(kclReducer(kcl, { type: 'bench', changes: { first: 9 } }).bench).toMatchObject({ first: 9, second: 6, closed: true })
    expect(kvlUnlocked(kvlReducer({ ...startKvl(), stage: 6, finished: true }, found))).toMatchObject({ cells: true, closed: false })
    expect(theveninUnlocked(theveninReducer({ ...startThevenin(), stage: 6, finished: true }, found))).toEqual({ load: true, closed: false, build: false })
    expect(nortonUnlocked(nortonReducer({ ...startNorton(), stage: 6, finished: true }, found))).toEqual({ load: true, closed: false, build: false })
  })

  it('cannot be reached before the jobs are done', () => {
    const state = startLesson()
    expect(lessonReducer(state, { type: 'ending', step: 'found' })).toBe(state)
  })

  it('is left behind when the student goes back to an earlier step', () => {
    const over = { stage: 6, furthest: 6, finished: true, ending: 'found' } as const
    const back = { type: 'go', stage: 1 } as const
    const left = { stage: 1, finished: false, ending: 'solved' }
    expect(lessonReducer({ ...startLesson(), ...over }, back)).toMatchObject(left)
    expect(kclReducer({ ...startKcl(), ...over }, back)).toMatchObject(left)
    expect(kvlReducer({ ...startKvl(), ...over }, back)).toMatchObject(left)
    expect(theveninReducer({ ...startThevenin(), ...over }, back)).toMatchObject(left)
    expect(nortonReducer({ ...startNorton(), ...over }, back)).toMatchObject(left)
  })
})
