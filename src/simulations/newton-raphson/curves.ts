import { crossingsOf, type Curve, newton, type Run, validateRun } from '../../engine/numerical-methods/newton'
import { formatQuantity } from '../../utils/format'
import { seededRandom } from '../../utils/random'

/** square: x² − c. cubic: x³ − 2x + c. bend: arctan x. upright: the cube root of x. */
export type CurveKind = 'square' | 'cubic' | 'bend' | 'upright'

export interface CurveSpec {
  kind: CurveKind
  /** The number students can change. Ignored by the curves without one. */
  c: number
}

/** The part of the plane a drawing shows. */
export interface Window {
  x: readonly [number, number]
  y: readonly [number, number]
}

/** Has a crossing at √2, which no fraction can write exactly. */
export const ROOT_TWO: CurveSpec = { kind: 'square', c: 2 }
/** The example in Newton's own notes. */
export const NEWTONS: CurveSpec = { kind: 'cubic', c: -5 }
/** From 0, this one goes round for ever. */
export const LOOPING: CurveSpec = { kind: 'cubic', c: 2 }

const signed = (c: number) => (c === 0 ? '' : ` ${c < 0 ? '−' : '+'} ${formatQuantity(Math.abs(c))}`)

export const CURVES: Record<CurveKind, { formula: (c: number) => string; curve: (c: number) => Curve; window: (c: number) => Window; c?: { min: number; max: number; step: number } }> = {
  square: {
    formula: (c) => `x²${signed(-c)}`,
    curve: (c) => ({ f: (x) => x * x - c, slope: (x) => 2 * x }),
    window: (c) => ({ x: [-3.4, 3.4], y: [-Math.max(3, c * 1.3), 8] }),
    c: { min: 1, max: 9, step: 1 },
  },
  cubic: {
    formula: (c) => `x³ − 2x${signed(c)}`,
    curve: (c) => ({ f: (x) => x ** 3 - 2 * x + c, slope: (x) => 3 * x * x - 2 }),
    window: (c) => ({ x: [-3.4, 3.4], y: c < 0 ? [c - 3, 7] : [-4, 7] }),
    c: { min: -5, max: 5, step: 0.5 },
  },
  bend: {
    formula: () => 'arctan x',
    curve: () => ({ f: Math.atan, slope: (x) => 1 / (1 + x * x) }),
    window: () => ({ x: [-5, 5], y: [-2.2, 2.2] }),
  },
  upright: {
    formula: () => '∛x',
    curve: () => upright({ f: (x) => x, slope: () => 1 }),
    window: () => ({ x: [-5, 5], y: [-2.2, 2.2] }),
  },
}

/** The cube root of a curve. It crosses zero in the same places, but stands straight up there. */
export function upright({ f, slope }: Curve): Curve {
  return { f: (x) => Math.cbrt(f(x)), slope: (x) => slope(x) / (3 * Math.cbrt(f(x)) ** 2) }
}

export const curveOf = ({ kind, c }: CurveSpec) => CURVES[kind].curve(c)
export const formulaOf = ({ kind, c }: CurveSpec) => CURVES[kind].formula(c)
export const windowOf = ({ kind, c }: CurveSpec) => CURVES[kind].window(c)

/** Every crossing, found by halving. All of these curves cross well inside this range. */
export const crossings = (spec: CurveSpec) => crossingsOf(curveOf(spec), -8.01, 8)
export const nearest = (places: readonly number[], x: number) => places.reduce((best, place) => (Math.abs(place - x) < Math.abs(best - x) ? place : best))

/** A curve and where to start on it. */
export interface Start {
  spec: CurveSpec
  start: number
}

export const runFrom = ({ spec, start }: Start): Run => newton(curveOf(spec), start)

/** Known tricky starts: a clean run, a flat spot, a loop, and one that runs away. */
const boundaryStarts = (): Start[] => [
  { spec: ROOT_TWO, start: 1 },
  { spec: ROOT_TWO, start: 0 },
  { spec: LOOPING, start: 0 },
  { spec: { kind: 'bend', c: 0 }, start: 1.5 },
  { spec: NEWTONS, start: 2 },
]

function generateStart(seed: number): Start {
  const random = seededRandom(seed)
  const kind = (['square', 'cubic', 'bend'] as const)[Math.floor(random() * 3)]!
  const { c } = CURVES[kind]
  const spec = { kind, c: c ? c.min + c.step * Math.floor(random() * ((c.max - c.min) / c.step + 1)) : 0 }
  return { spec, start: Math.round((random() * 6 - 3) * 10) / 10 || 0 }
}

/** The lab's engine, in the shape every subject shares. */
export const newtonEngine = {
  validate: ({ spec, start }: Start) => validateRun(curveOf(spec), start),
  run: runFrom,
  generate: generateStart,
  boundaryCases: boundaryStarts,
}

export const DECIMALS = 12

/** How many decimals of a guess already agree with the crossing, counted as they are written. */
export function decimalsRight(guess: number, crossing: number): number {
  const [written, true_] = [guess.toFixed(DECIMALS), crossing.toFixed(DECIMALS)]
  const point = true_.indexOf('.')
  for (let i = 0; i < true_.length; i += 1) if (written[i] !== true_[i]) return Math.max(0, i - point - 1)
  return DECIMALS
}
