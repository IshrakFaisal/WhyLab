/** A curve and how steep it is at each point. */
export interface Curve {
  f: (x: number) => number
  slope: (x: number) => number
}

/** How a run ends. Only `arrived` has found a crossing. */
export type Outcome = 'arrived' | 'flat' | 'repeats' | 'runs-away' | 'gave-up'

export interface Run {
  /** The start, then every guess after it. */
  guesses: readonly number[]
  outcome: Outcome
  /** The guesses it keeps going round, if it repeats. */
  cycle?: readonly number[]
}

export const MAX_ROUNDS = 50
/** Smaller steps than this, relative to the guess, are rounding inside the computer. */
const SETTLED = 1e-12
const ON_ZERO = 1e-14
const LEVEL = 1e-12
const FAR = 1e6
const SAME = 1e-9

/** Readable problems with a run. Empty if it can be worked out. */
export function validateRun(curve: Curve, start: number): string[] {
  if (!Number.isFinite(start)) return ['The start must be a number.']
  return Number.isFinite(curve.f(start)) ? [] : ['The curve has no height at this start.']
}

/** Where the tangent at x meets zero. Not finite where the curve is level. */
export const nextGuess = ({ f, slope }: Curve, x: number) => x - f(x) / slope(x)

/** Follows tangent lines down to zero, one after another, until something settles it. */
export function newton(curve: Curve, start: number, limit = MAX_ROUNDS): Run {
  const guesses = [start]
  for (let round = 0; round < limit; round += 1) {
    const x = guesses.at(-1)!
    if (Math.abs(curve.f(x)) <= ON_ZERO) return { guesses, outcome: 'arrived' }
    if (Math.abs(curve.slope(x)) < LEVEL) return { guesses, outcome: 'flat' }
    const next = nextGuess(curve, x)
    if (!Number.isFinite(next) || Math.abs(next) > FAR) return { guesses, outcome: 'runs-away' }
    guesses.push(next)
    if (Math.abs(next - x) <= SETTLED * Math.max(1, Math.abs(x))) return { guesses, outcome: 'arrived' }
    const before = guesses.slice(0, -2).findIndex((old) => Math.abs(old - next) < SAME)
    if (before >= 0) return { guesses, outcome: 'repeats', cycle: guesses.slice(before, -1) }
  }
  return { guesses, outcome: 'gave-up' }
}

/** Halves the gap between two points on either side of zero. Slow, but it can't miss, so it checks the other method. */
export function bisect({ f }: Curve, low: number, high: number): number {
  const sign = Math.sign(f(low))
  for (let i = 0; i < 100; i += 1) {
    const middle = (low + high) / 2
    if (Math.sign(f(middle)) === sign) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Every place between two points where the curve changes sign. */
export function crossingsOf(curve: Curve, from: number, to: number, pieces = 1600): number[] {
  const at = (i: number) => from + ((to - from) * i) / pieces
  const found: number[] = []
  for (let i = 0; i < pieces; i += 1) {
    const [a, b] = [curve.f(at(i)), curve.f(at(i + 1))]
    if (a === 0) found.push(at(i))
    else if (a * b < 0) found.push(bisect(curve, at(i), at(i + 1)))
  }
  return found
}
