import { crossingsOf, newton, type Run } from '../../engine/numerical-methods/newton'
import type { SubjectAxis } from '../../engine/truth-map/subject'
import { computeTruthMap } from '../../engine/truth-map/truth-map'
import { CURVES, nearest, upright } from './curves'

/** Rounds a quick start may take. */
export const QUICK = 10

/** Where a run from one point of the map ends, and the crossings it could have reached. */
export interface Trial {
  run: Run
  start: number
  places: readonly number[]
}

export const MAP_CLAIMS = [
  { id: 'every', label: 'Every start reaches a crossing', says: () => 'reaches a crossing', holds: ({ run }: Trial) => run.outcome === 'arrived' },
  {
    id: 'nearest',
    label: 'Every start reaches the crossing nearest to it',
    says: ({ places, start }: Trial) => `reaches ${nearest(places, start).toFixed(3).replace('-', '−')}`,
    holds: ({ run, places, start }: Trial) => run.outcome === 'arrived' && Math.abs(run.guesses.at(-1)! - nearest(places, start)) < 1e-6,
  },
  { id: 'quick', label: `Every start is there within ${QUICK} lines`, says: () => `there in ${QUICK} lines or fewer`, holds: ({ run }: Trial) => run.outcome === 'arrived' && run.guesses.length - 1 <= QUICK },
] as const
export type MapClaim = (typeof MAP_CLAIMS)[number]['id']
export const claimOf = (id: MapClaim) => MAP_CLAIMS.find((claim) => claim.id === id)!

export const START: SubjectAxis = { min: -3, max: 3, count: 152, unit: '', unitName: '', name: 'Start', ticks: [-3, -2, -1, 0, 1, 2, 3], start: 0, step: 0.05 }
export const SHIFT: SubjectAxis = { min: 0, max: 3, count: 76, unit: '', unitName: '', name: 'c', ticks: [0, 1, 2, 3], start: 2, step: 0.05 }

const cubic = CURVES.cubic.curve
/** Moving c only lifts the curve, so the crossings are the same for a whole row. */
const placesFor = (c: number) => crossingsOf(cubic(c), -4.01, 4)

export function trialAt(start: number, c: number, standing: boolean, places = placesFor(c)): Trial {
  return { run: newton(standing ? upright(cubic(c)) : cubic(c), start), start, places }
}

/** Each point is one start on the curve x³ − 2x + c. A claim is true there or not, so 1 stands for true. */
export function startMap(claim: MapClaim, standing: boolean) {
  const { holds } = claimOf(claim)
  const rows = new Map<number, number[]>()
  return computeTruthMap({
    x: START,
    y: SHIFT,
    tolerance: 0,
    claim: () => ({ ok: true, value: 1 }),
    model: (start, c) => {
      if (!rows.has(c)) rows.set(c, placesFor(c))
      return holds(trialAt(start, c, standing, rows.get(c))) ? 1 : 0
    },
  })
}
