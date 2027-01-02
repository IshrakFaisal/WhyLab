import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { nextGuess } from '../../engine/numerical-methods/newton'
import { cellCentre } from '../../engine/truth-map/truth-map'
import { crossings, curveOf, type CurveSpec, decimalsRight, formulaOf, LOOPING, newtonEngine, NEWTONS, ROOT_TWO, runFrom, windowOf } from './curves'
import { findMiss, LINE_VARIABLES, lineAt, testLines } from './lines'
import { cornerSide, nextSide } from './field'
import { SHIFT, START, startMap, trialAt } from './start-map'
import { CLOSE, covered, findLostStart, START_CLAIMS } from './starts'

const miss = (source: string) => {
  const parsed = parseFormula(source, LINE_VARIABLES)
  if (!parsed.ok) throw new Error(parsed.error)
  return findMiss(parsed.node)
}
const bend: CurveSpec = { kind: 'bend', c: 0 }
const standing: CurveSpec = { kind: 'upright', c: 0 }

describe('the curves', () => {
  it.each([ROOT_TWO, { kind: 'square', c: 7 }, NEWTONS, LOOPING, bend, standing] as CurveSpec[])('gives $kind $c the slope its heights have', (spec) => {
    const { f, slope } = curveOf(spec)
    for (const x of [-2.3, -0.9, 0.4, 1.1, 2.7]) expect(slope(x)).toBeCloseTo((f(x + 1e-5) - f(x - 1e-5)) / 2e-5, 5)
  })

  it('writes each curve down', () => {
    expect([ROOT_TWO, NEWTONS, LOOPING, { kind: 'cubic', c: 0 }, bend, standing].map((spec) => formulaOf(spec as CurveSpec))).toEqual(['x² − 2', 'x³ − 2x − 5', 'x³ − 2x + 2', 'x³ − 2x', 'arctan x', '∛x'])
  })

  it('shows every crossing in the drawing', () => {
    for (const spec of [ROOT_TWO, NEWTONS, LOOPING, bend, standing]) {
      const { x } = windowOf(spec)
      const places = crossings(spec)
      expect(places.length).toBeGreaterThan(0)
      for (const place of places) expect(place > x[0] && place < x[1]).toBe(true)
    }
  })

  it('solves the example in Newton’s own notes', () => {
    const { guesses, outcome } = runFrom({ spec: NEWTONS, start: 2 })
    expect(guesses[1]).toBeCloseTo(2.1, 12)
    expect(guesses[2]).toBeCloseTo(2.0946, 4)
    expect(outcome).toBe('arrived')
  })

  it('agrees with the halving method wherever it arrives', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const at = newtonEngine.generate(seed)
      expect(newtonEngine.validate(at)).toEqual([])
      const { guesses, outcome } = newtonEngine.run(at)
      if (outcome === 'arrived') expect(Math.min(...crossings(at.spec).map((place) => Math.abs(place - guesses.at(-1)!)))).toBeLessThan(1e-6)
    }
    expect(newtonEngine.boundaryCases().map((at) => runFrom(at).outcome)).toEqual(['arrived', 'flat', 'repeats', 'runs-away', 'arrived'])
    expect(newtonEngine.generate(5)).toEqual(newtonEngine.generate(5))
  })

  it('doubles its distance from the crossing of ∛x each round', () => {
    expect(runFrom({ spec: standing, start: 0.5 })).toMatchObject({ outcome: 'runs-away' })
    expect(runFrom({ spec: standing, start: 0.5 }).guesses.slice(0, 4)).toEqual([0.5, -1, 2, -4].map((x) => expect.closeTo(x, 9)))
  })
})

describe('counting right decimals', () => {
  it('gives the figures the lesson quotes for √2', () => {
    const count = (start: number) => runFrom({ spec: ROOT_TWO, start }).guesses.slice(0, 5).map((x) => decimalsRight(x, Math.SQRT2))
    expect(count(1)).toEqual([0, 0, 2, 5, 11])
    expect(count(2)).toEqual([0, 0, 2, 5, 11])
  })

  it('counts nothing when the whole number or the sign is wrong, and everything when it is exact', () => {
    expect(decimalsRight(2.414213562373, Math.SQRT2)).toBe(0)
    expect(decimalsRight(-Math.SQRT2, Math.SQRT2)).toBe(0)
    expect(decimalsRight(Math.SQRT2, Math.SQRT2)).toBe(12)
  })
})

describe('formulas for the next guess', () => {
  it('breaks the ones students are likely to try', () => {
    expect(miss('x - f')).toMatchObject({ at: { spec: ROOT_TWO, start: 1 }, claim: { value: 2 }, line: { next: 1.5 }, passed: 0 })
    // Right for every line on x² − 2, and only there.
    expect(miss('x/2 + 1/x')).toMatchObject({ at: { spec: { kind: 'square', c: 3 }, start: 1 }, claim: { value: 1.5 }, line: { next: 2 }, passed: 7 })
    // Right for every x² − c, because the slope there is 2x.
    expect(miss('x - f/(2*x)')).toMatchObject({ at: { spec: NEWTONS, start: 2 }, claim: { value: 2.25 }, line: { next: 2.1 }, passed: 10 })
    expect(miss('x + f/s')).not.toBeNull()
    expect(miss('x - s/f')).not.toBeNull()
  })

  it('accepts the established step, however it is written', () => {
    expect(miss('x - f/s')).toBeNull()
    expect(miss('(x*s - f)/s')).toBeNull()
    expect(testLines().length).toBeGreaterThan(180)
  })

  it('reads the same line the method follows', () => {
    const at = { spec: NEWTONS, start: 2 }
    expect(lineAt(at)).toEqual({ x: 2, height: -1, slope: 10, next: nextGuess(curveOf(NEWTONS), 2) })
  })
})

describe('claims about where to start', () => {
  it('finds a level spot first, then a loop', () => {
    expect(findLostStart('any')).toMatchObject({ at: { spec: ROOT_TWO, start: 0 }, run: { outcome: 'flat' }, passed: 0 })
    expect(findLostStart('sloped')).toMatchObject({ at: { spec: LOOPING, start: 0 }, run: { outcome: 'repeats', cycle: [0, 1] } })
  })

  it('finds no failure close to a crossing', () => {
    expect(findLostStart('close')).toBeNull()
    expect(covered('close').length).toBeGreaterThanOrEqual(40)
    for (const { spec, start } of covered('close')) expect(Math.min(...crossings(spec).map((place) => Math.abs(place - start)))).toBeLessThanOrEqual(CLOSE + 1e-9)
    expect(START_CLAIMS.filter(({ value }) => !findLostStart(value))).toHaveLength(1)
  })
})

describe('the Truth Map of starts', () => {
  const cell = (start: number, c: number) => {
    const column = Math.floor(((start - START.min) / (START.max - START.min)) * START.count)
    const row = Math.floor(((c - SHIFT.min) / (SHIFT.max - SHIFT.min)) * SHIFT.count)
    return { index: row * START.count + column, start: cellCentre(START, column), c: cellCentre(SHIFT, row) }
  }

  it('opens on the start that repeats 0, 1, 0, 1', () => {
    expect(trialAt(START.start, SHIFT.start, false).run).toMatchObject({ outcome: 'repeats', cycle: [0, 1] })
  })

  it('has gaps only once the curve has lost two of its crossings', () => {
    const map = startMap('every', false)
    expect(map.total).toBe(11552)
    const gaps = [...map.cells.entries()].filter(([, held]) => !held).map(([index]) => cellCentre(SHIFT, Math.floor(index / START.count)))
    // The lower turning point of x³ − 2x + c touches zero at c = (4/3)√(2/3).
    expect(Math.min(...gaps)).toBeGreaterThan((4 / 3) * Math.sqrt(2 / 3))
    expect(map.holds / map.total).toBeGreaterThan(0.85)
    expect(map.holds / map.total).toBeLessThan(0.95)
  })

  it('shows that the nearest crossing is not always the one it reaches', () => {
    const [every, close, quick] = (['every', 'nearest', 'quick'] as const).map((claim) => startMap(claim, false))
    expect(close!.holds).toBeLessThan(every!.holds)
    expect(quick!.holds).toBeLessThan(every!.holds)
    const { index, start, c } = cell(0.9, 0.5)
    const { run, places } = trialAt(start, c, false)
    expect(run.outcome).toBe('arrived')
    expect(every!.cells[index]).toBe(1)
    expect(places).toHaveLength(3)
  })

  it('fails everywhere when every crossing stands straight up', () => {
    expect(startMap('every', true).holds).toBe(0)
  })
})

describe('turning a rectangle into a square', () => {
  it('takes the same step as the method on x² − area', () => {
    for (const area of [12, 16, 20, 36])
      for (const width of [2, 3.5, 6, 8]) {
        expect(nextSide({ area, width })).toBeCloseTo(nextGuess(curveOf({ kind: 'square', c: area }), width), 12)
        // The missing corner is the height of the curve at the next guess.
        expect(cornerSide({ area, width }) ** 2).toBeCloseTo(nextSide({ area, width }) ** 2 - area, 9)
      }
  })
})
