import { describe, expect, it } from 'vitest'
import { cellCentre, compare, computeTruthMap, FAILS, HOLDS, UNDEFINED } from './truth-map'

describe('cellCentre', () => {
  it('returns the middle of each cell', () => {
    const axis = { min: 0, max: 10, count: 5 }
    expect([0, 1, 2, 3, 4].map((i) => cellCentre(axis, i))).toEqual([1, 3, 5, 7, 9])
  })
})

describe('compare', () => {
  it('measures the error against the model, not the claim', () => {
    expect(compare(95, 100, 0.05).holds).toBe(true)
    expect(compare(105, 100, 0.05).holds).toBe(true)
    expect(compare(94.9, 100, 0.05).holds).toBe(false)
    expect(compare(105.1, 100, 0.05).holds).toBe(false)
  })

  it('reports the difference and relative error', () => {
    expect(compare(10, 20, 0.05)).toEqual({ holds: false, difference: -10, relativeError: 0.5 })
  })

  it('only accepts an exact match when the model gives zero', () => {
    expect(compare(0, 0, 0.05)).toEqual({ holds: true, difference: 0, relativeError: 0 })
    expect(compare(0.1, 0, 0.05)).toMatchObject({ holds: false, relativeError: Infinity })
  })
})

describe('computeTruthMap', () => {
  const x = { min: 0, max: 2, count: 2 } // centres 0.5, 1.5
  const y = { min: 0, max: 4, count: 2 } // centres 1, 3

  it('stores rows of y from low to high, with x running along each row', () => {
    const map = computeTruthMap({
      x,
      y,
      tolerance: 0.05,
      claim: (px, py) => ({ ok: true, value: px > 1 && py < 2 ? 1 : 99 }),
      model: () => 1,
    })
    expect([...map.cells]).toEqual([FAILS, HOLDS, FAILS, FAILS])
    expect(map).toMatchObject({ total: 4, holds: 1, fails: 3, undefinedCount: 0, problem: null })
  })

  it('never counts an undefined point as holding', () => {
    const map = computeTruthMap({
      x,
      y,
      tolerance: 0.05,
      claim: (px) => (px < 1 ? { ok: false, problem: 'division-by-zero' } : { ok: true, value: 1 }),
      model: () => 1,
    })
    expect([...map.cells]).toEqual([UNDEFINED, HOLDS, UNDEFINED, HOLDS])
    expect(map).toMatchObject({ holds: 2, fails: 0, undefinedCount: 2, problem: 'division-by-zero' })
  })
})
