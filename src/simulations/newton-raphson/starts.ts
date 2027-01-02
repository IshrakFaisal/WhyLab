import type { Run } from '../../engine/numerical-methods/newton'
import { crossings, curveOf, type CurveSpec, LOOPING, NEWTONS, ROOT_TWO, runFrom, type Start } from './curves'

/** Claims about which starts reach a crossing. */
export const START_CLAIMS = [
  { value: 'any', label: 'any start at all' },
  { value: 'sloped', label: 'any start where the curve isn’t level' },
  { value: 'close', label: 'any start close enough to a crossing' },
] as const
export type StartClaim = (typeof START_CLAIMS)[number]['value']

/** What "close enough" means on the test curves. */
export const CLOSE = 0.1

const covers: Record<StartClaim, (start: Start) => boolean> = {
  any: () => true,
  sloped: ({ spec, start }) => curveOf(spec).slope(start) !== 0,
  close: ({ spec, start }) => crossings(spec).some((place) => Math.abs(place - start) <= CLOSE + 1e-9),
}

const ON: readonly CurveSpec[] = [ROOT_TWO, LOOPING, NEWTONS, { kind: 'bend', c: 0 }, { kind: 'square', c: 7 }, { kind: 'cubic', c: 0.5 }]
const EVENLY = Array.from({ length: 25 }, (_, i) => (i - 12) / 4)

/** Every claim is tried on the starts it covers: 25 evenly spaced ones on each curve, and five close to each crossing. Starts nearest 0 come first. */
export const testStarts = (): Start[] =>
  ON.flatMap((spec) => [
    ...[...EVENLY].sort((a, b) => Math.abs(a) - Math.abs(b) || b - a).map((start) => ({ spec, start })),
    ...crossings(spec).flatMap((place) => [-CLOSE, -CLOSE / 2, 0.01, CLOSE / 2, CLOSE].map((off) => ({ spec, start: place + off }))),
  ])

export interface StartFailure {
  at: Start
  run: Run
  passed: number
}

export const covered = (claim: StartClaim) => testStarts().filter(covers[claim])

/** The first covered start that never reaches a crossing, or null if they all do. */
export function findLostStart(claim: StartClaim): StartFailure | null {
  for (const [passed, at] of covered(claim).entries()) {
    const run = runFrom(at)
    if (run.outcome !== 'arrived') return { at, run, passed }
  }
  return null
}
