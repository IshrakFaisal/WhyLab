import { describe, expect, it } from 'vitest'
import { bisect, crossingsOf, type Curve, newton, validateRun } from './newton'

const square: Curve = { f: (x) => x * x - 2, slope: (x) => 2 * x }
const cubic: Curve = { f: (x) => x ** 3 - 2 * x + 2, slope: (x) => 3 * x * x - 2 }
const bend: Curve = { f: Math.atan, slope: (x) => 1 / (1 + x * x) }

describe('the Newton–Raphson method', () => {
  it('finds √2 from 1, as in the project’s test cases', () => {
    const run = newton(square, 1)
    expect(run.outcome).toBe('arrived')
    expect(run.guesses.at(-1)).toBeCloseTo(1.41421356, 8)
    expect(run.guesses.slice(0, 4)).toEqual([1, 1.5, 17 / 12, 577 / 408].map((x) => expect.closeTo(x, 12)))
  })

  it('reports that x³ − 2x + 2 from 0 repeats 0, 1, 0, 1', () => {
    expect(newton(cubic, 0)).toMatchObject({ outcome: 'repeats', guesses: [0, 1, 0], cycle: [0, 1] })
  })

  it('stops at a flat spot, where the line never comes down', () => {
    expect(newton(square, 0)).toMatchObject({ outcome: 'flat', guesses: [0] })
  })

  it('notices guesses that run away', () => {
    const run = newton(bend, 1.5)
    expect(run.outcome).toBe('runs-away')
    expect(Math.abs(run.guesses[3]!)).toBeGreaterThan(Math.abs(run.guesses[2]!))
    expect(newton(bend, 1).outcome).toBe('arrived')
  })

  it('stops after a fixed number of rounds', () => {
    const never: Curve = { f: (x) => x * x + 1, slope: (x) => 2 * x }
    const run = newton(never, 0.7, 12)
    expect(run.outcome).toBe('gave-up')
    expect(run.guesses).toHaveLength(13)
  })

  it('takes no step from a start that is already a crossing', () => {
    expect(newton(bend, 0)).toMatchObject({ outcome: 'arrived', guesses: [0] })
  })

  it('refuses a run it cannot work out', () => {
    expect(validateRun(square, 1)).toEqual([])
    expect(validateRun(square, NaN)).toEqual(['The start must be a number.'])
    expect(validateRun({ f: Math.log, slope: (x) => 1 / x }, -1)).toEqual(['The curve has no height at this start.'])
  })
})

describe('the slow method used as a check', () => {
  it('halves its way to a crossing', () => {
    expect(bisect(square, 1, 2)).toBeCloseTo(Math.SQRT2, 14)
  })

  it('finds every crossing in a range, including one it lands on exactly', () => {
    expect(crossingsOf(square, -4, 4)).toEqual([expect.closeTo(-Math.SQRT2, 12), expect.closeTo(Math.SQRT2, 12)])
    expect(crossingsOf(bend, -4, 4)).toEqual([expect.closeTo(0, 12)])
    expect(crossingsOf({ f: (x) => x * x + 1, slope: (x) => 2 * x }, -4, 4)).toEqual([])
  })
})
