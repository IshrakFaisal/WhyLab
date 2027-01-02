import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { BOX_A, HIDDEN_COIL, LOAD, type Network, readNetwork, readStandIn, theveninOf } from '../../simulations/thevenin/box'
import { seededRandom } from '../../utils/random'
import type { Build } from './readings'

/** foretell: a sealed supply under a new load. replace: a whole box by one battery and one coil. load: the load that gets a set voltage. */
export type ChallengeKind = 'foretell' | 'replace' | 'load'
export const CHALLENGES: readonly ChallengeKind[] = ['foretell', 'replace', 'load']

export interface ForetellJob {
  kind: 'foretell'
  /** What the box really holds. Never shown before the job is solved. */
  hidden: Build
  /** With nothing connected, in volts. */
  open: number
  tested: { load: number; voltage: number }
  load: number
  answer: number
}
export interface ReplaceJob {
  kind: 'replace'
  box: Network
  answer: Build
}
export interface LoadJob {
  kind: 'load'
  box: Network
  target: number
  answer: number
}
export type Challenge = ForetellJob | ReplaceJob | LoadJob
export type Outcome = 'solved' | 'too-high' | 'too-low' | 'wrong-battery' | 'wrong-coil'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
const isWhole = (value: number) => near(value, Math.round(value))
const upTo = (max: number, min = 1) => Array.from({ length: max - min + 1 }, (_, i) => min + i)

/** Boxes whose stand-in comes out to whole cells and whole ohms. Leaves out the lesson's own box. */
const BOXES: { box: Network; answer: Build }[] = upTo(12, 3).flatMap((cells) =>
  upTo(12).flatMap((series) =>
    upTo(12).flatMap((shunt) => {
      const answer = { cells: (cells * shunt) / (series + shunt), coil: (series * shunt) / (series + shunt) }
      const fits = isWhole(answer.cells) && answer.cells >= 2 && answer.cells <= MAX_CELLS && isWhole(answer.coil) && answer.coil <= HIDDEN_COIL.max
      const taught = cells === BOX_A.cells && series === BOX_A.series && shunt === BOX_A.shunt
      return fits && series !== shunt && !taught ? [{ box: { cells, series, shunt }, answer }] : []
    }),
  ),
)

const under = ({ cells, coil }: Build, load: number) => readStandIn({ voltage: cells * CELL_VOLTAGE, resistance: coil }, load).voltage
/** Loads that give a box a voltage to the nearest half volt. */
const neatLoads = (build: Build) => upTo(LOAD.max).filter((load) => isWhole(2 * under(build, load)))

const SUPPLIES: Build[] = upTo(MAX_CELLS, 4).flatMap((cells) => upTo(6, 2).map((coil) => ({ cells, coil }))).filter((build) => neatLoads(build).length >= 2)
const LOADED = BOXES.flatMap(({ box, answer }) => neatLoads(answer).filter((load) => load > 1).map((load) => ({ box, answer, load })))

/** The same kind and seed always give the same job. Seed 0 is picked by hand. */
export function makeChallenge(kind: ChallengeKind, seed: number): Challenge {
  const random = seededRandom(seed)
  const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!
  const half = (volts: number) => Math.round(2 * volts) / 2
  switch (kind) {
    case 'foretell': {
      const hidden = seed === 0 ? { cells: 6, coil: 3 } : pick(SUPPLIES)
      const tried = seed === 0 ? 6 : pick(neatLoads(hidden))
      const load = seed === 0 ? 3 : pick(neatLoads(hidden).filter((other) => other !== tried))
      return {
        kind,
        hidden,
        open: hidden.cells * CELL_VOLTAGE,
        tested: { load: tried, voltage: half(under(hidden, tried)) },
        load,
        answer: half(under(hidden, load)),
      }
    }
    case 'replace':
      return { kind, ...(seed === 0 ? { box: { cells: 6, series: 3, shunt: 6 }, answer: { cells: 4, coil: 2 } } : pick(BOXES)) }
    case 'load': {
      const { box, answer, load } = seed === 0 ? { box: { cells: 12, series: 3, shunt: 6 }, answer: { cells: 8, coil: 2 }, load: 6 } : pick(LOADED)
      return { kind, box, target: half(under(answer, load)), answer: load }
    }
  }
}

export const checkForetell = ({ answer }: ForetellJob, guess: number): Outcome =>
  near(guess, answer) ? 'solved' : guess > answer ? 'too-high' : 'too-low'

/** The hidden coil that would make a voltage under a load true. Null if nothing is left for it to take. */
export const impliedCoil = (open: number, load: number, voltage: number): number | null =>
  voltage > 0 && voltage < open ? ((open - voltage) * load) / voltage : null

export function checkReplace({ box }: ReplaceJob, build: Build): Outcome {
  const { voltage, resistance } = theveninOf(box)
  if (!near(build.cells * CELL_VOLTAGE, voltage)) return 'wrong-battery'
  return near(build.coil, resistance) ? 'solved' : 'wrong-coil'
}

export function checkLoad({ box, target }: LoadJob, load: number): Outcome {
  const { voltage } = readNetwork(box, load)
  return near(voltage, target) ? 'solved' : voltage > target ? 'too-high' : 'too-low'
}
