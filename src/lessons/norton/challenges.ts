import { nortonOf, readSteady, SOURCE, type Steady } from '../../simulations/norton/box'
import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { BOX_A, HIDDEN_COIL, LOAD, type Network, readStandIn } from '../../simulations/thevenin/box'
import { seededRandom } from '../../utils/random'
import { type Build, standInOf } from '../thevenin/readings'

/** fuse: a sealed supply's current through plain wire. replace: a whole box by a steady source and one coil. share: the load that gets a set current. */
export type ChallengeKind = 'fuse' | 'replace' | 'share'
export const CHALLENGES: readonly ChallengeKind[] = ['fuse', 'replace', 'share']

export interface FuseJob {
  kind: 'fuse'
  /** What the supply really holds. Never shown before the job is solved. */
  hidden: Build
  /** With nothing connected, in volts. */
  open: number
  tested: { load: number; voltage: number; current: number }
  /** Through plain wire, in amperes. */
  answer: number
}
export interface ReplaceJob {
  kind: 'replace'
  box: Network
  answer: Steady
}
export interface ShareJob {
  kind: 'share'
  box: Steady
  /** The current the load must carry. */
  target: number
  answer: number
}
export type Challenge = FuseJob | ReplaceJob | ShareJob
export type Outcome = 'solved' | 'too-high' | 'too-low' | 'wrong-source' | 'wrong-coil'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
const isWhole = (value: number) => near(value, Math.round(value))
const upTo = (max: number, min = 1) => Array.from({ length: max - min + 1 }, (_, i) => min + i)
const half = (value: number) => Math.round(2 * value) / 2
const fitsSource = (amps: number) => isWhole(amps / SOURCE.step) && amps > 0 && amps <= SOURCE.max

/** Supplies whose readings and short-circuit current all come out to halves. */
const SUPPLIES = upTo(MAX_CELLS, 3).flatMap((cells) =>
  upTo(6, 2).flatMap((coil) =>
    fitsSource((cells * CELL_VOLTAGE) / coil)
      ? upTo(LOAD.max).flatMap((load) => {
          const { voltage, current } = readStandIn(standInOf({ cells, coil }), load)
          return isWhole(2 * voltage) && isWhole(2 * current) ? [{ hidden: { cells, coil }, load }] : []
        })
      : [],
  ),
)

/** Boxes whose stand-in the source and the coil can be set to. Leaves out the lesson's own box. */
const BOXES: { box: Network; answer: Steady }[] = upTo(12, 3).flatMap((cells) =>
  upTo(12).flatMap((series) =>
    upTo(12).flatMap((shunt) => {
      const answer = { amps: (cells * CELL_VOLTAGE) / series, coil: (series * shunt) / (series + shunt) }
      const taught = cells === BOX_A.cells && series === BOX_A.series && shunt === BOX_A.shunt
      const fits = fitsSource(answer.amps) && isWhole(answer.coil) && answer.coil <= HIDDEN_COIL.max
      return fits && series !== shunt && !taught ? [{ box: { cells, series, shunt }, answer }] : []
    }),
  ),
)

const SHARED = upTo(SOURCE.max / SOURCE.step, 3).flatMap((steps) =>
  upTo(HIDDEN_COIL.max, 2).flatMap((coil) => {
    const box = { amps: steps * SOURCE.step, coil }
    return upTo(LOAD.max, 2).flatMap((load) => (isWhole(2 * readSteady(box, load).current) ? [{ box, load }] : []))
  }),
)

/** The same kind and seed always give the same job. Seed 0 is picked by hand. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const random = seededRandom(seed)
  const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!
  switch (kind) {
    case 'fuse': {
      const { hidden, load } = seed === 0 ? { hidden: { cells: 5, coil: 3 }, load: 2 } : pick(SUPPLIES)
      const { voltage, current } = readStandIn(standInOf(hidden), load)
      const open = hidden.cells * CELL_VOLTAGE
      return { kind, hidden, open, tested: { load, voltage: half(voltage), current: half(current) }, answer: half(open / hidden.coil) }
    }
    case 'replace':
      return { kind, ...(seed === 0 ? { box: { cells: 6, series: 6, shunt: 3 }, answer: { amps: 1.5, coil: 2 } } : pick(BOXES)) }
    case 'share': {
      const { box, load } = seed === 0 ? { box: { amps: 3, coil: 6 }, load: 3 } : pick(SHARED)
      return { kind, box, target: half(readSteady(box, load).current), answer: load }
    }
  }
}

const against = (value: number, goal: number): Outcome => (near(value, goal) ? 'solved' : value > goal ? 'too-high' : 'too-low')

export const checkFuse = ({ answer }: FuseJob, guess: number) => against(guess, answer)

export function checkReplace({ box }: ReplaceJob, build: Steady): Outcome {
  const { amps, coil } = nortonOf(box)
  if (!near(build.amps, amps)) return 'wrong-source'
  return near(build.coil, coil) ? 'solved' : 'wrong-coil'
}

export const checkShare = ({ box, target }: ShareJob, load: number) => against(readSteady(box, load).current, target)
