import type { ReactNode } from 'react'
import { Hidden } from '../../components/boxes/Symbols'
import { Letter, Next } from '../../components/curve/Symbols'
import { Current } from '../../components/junction/Symbols'
import { Volts } from '../../components/loop/Symbols'
import { Part, Total } from '../../components/track/Symbols'
import { Sym } from '../../components/ui/Equation'
import type { ConceptId } from '../../concepts/concepts'
import { collide, momentumOf } from '../../engine/mechanics/collision'
import { readJunction } from '../../simulations/kcl/junction'
import { readLoop, type Three } from '../../simulations/kvl/loop'
import { NEWTONS, ROOT_TWO, type Start } from '../../simulations/newton-raphson/curves'
import { lineAt } from '../../simulations/newton-raphson/lines'
import { nortonOf } from '../../simulations/norton/box'
import { readBench } from '../../simulations/ohms-law/bench'
import { BOX_A, readNetwork, theveninOf } from '../../simulations/thevenin/box'
import { formatQuantity, formatReading } from '../../utils/format'
import type { Case } from './ending'

interface Quantity {
  /** Its name in the formula. */
  symbol: string
  label: ReactNode
  name: string
}

export interface Law {
  /** What the law works out, on the left of the equals sign. */
  target: { label: ReactNode; name: string; unit: string }
  quantities: readonly Quantity[]
  /** Measurements from the same models as the lesson. */
  cases: readonly Case[]
  /** Comes before the true figure. "The meter read" if left out. */
  found?: string
  kind: string
  by: string
  says: string
  /** What to try on the running circuit. */
  play: ReactNode
}

const figure = (value: number, unit: string) => `${formatQuantity(Number(value.toPrecision(3)))} ${unit}`

const coilCase = (length: number): Case => {
  const { voltage, current, resistance } = readBench({ cells: 8, length, closed: true, material: 'nichrome' })
  return { values: { I: current, R: resistance }, given: `${figure(current, 'A')} through ${figure(resistance, 'Ω')}`, result: voltage }
}
const forkCase = (first: number, second: number): Case => {
  const read = readJunction({ cells: 8, first, second, closed: true, joined: true })
  return { values: { I1: read.first, I2: read.second }, given: `branches of ${figure(read.first, 'A')} and ${figure(read.second, 'A')}`, result: read.main }
}
const loopCase = (coils: Three<number>): Case => {
  const { supply, drops } = readLoop({ cells: 8, coils, closed: true })
  return { values: { V1: drops[0], V2: drops[1], V3: drops[2] }, given: `coils that take ${drops.map((v) => formatQuantity(v)).join(', ')} V`, result: supply }
}
const standIn = theveninOf(BOX_A)
const batteryCase = (load: number): Case => {
  const { voltage, current } = readNetwork(BOX_A, load)
  return { values: { Vth: standIn.voltage, I: current, Rth: standIn.resistance }, given: `${load} Ω connected and ${figure(current, 'A')} flowing`, result: voltage }
}
const steady = nortonOf(BOX_A)
const steadyCase = (load: number): Case => {
  const { voltage, current } = readNetwork(BOX_A, load)
  return { values: { IN: steady.amps, V: voltage, RN: steady.coil }, given: `${load} Ω connected and ${figure(voltage, 'V')} across it`, result: current }
}

/** What both carts carry once they have parted, against what the law works out from before they met. */
const crashCase = (m1: number, v1: number, m2: number, v2: number): Case => {
  const crash = { m1, v1, m2, v2, e: 0.5 }
  return { values: { m1, v1, m2, v2 }, given: `${m1} kg at ${v1} m/s and ${m2} kg at ${formatReading(v2)} m/s before a crash`, result: momentumOf(crash, collide(crash)) }
}

const lineCase = (at: Start): Case => {
  const { x, height, slope, next } = lineAt(at)
  return { values: { x, f: height, s: slope }, given: `a guess of ${x}, height ${formatReading(height)} and slope ${formatReading(slope)}`, result: next }
}

const circuit = (move: string) => (
  <>
    <strong>The circuit is yours now.</strong> {move} The numbers change and the law still balances.
  </>
)

/** Concepts whose law is a formula. */
export type FormulaId = Exclude<ConceptId, 'dijkstra' | 'greedy'>

export const LAWS: Record<FormulaId, Law> = {
  'ohms-law': {
    target: { label: <Sym q="V" />, name: 'voltage', unit: 'V' },
    quantities: [
      { symbol: 'I', label: <Sym q="I" />, name: 'current' },
      { symbol: 'R', label: <Sym q="R" />, name: 'resistance' },
    ],
    cases: [coilCase(4), coilCase(10)],
    kind: 'A measured law',
    by: 'Georg Ohm, 1827',
    says: 'The voltage a wire needs is the current times its resistance. It holds while the resistance stays steady.',
    play: circuit('Tap the battery or slide the contact.'),
  },
  kcl: {
    target: { label: <Current />, name: 'main current', unit: 'A' },
    quantities: [
      { symbol: 'I1', label: <Current branch={1} />, name: 'branch 1' },
      { symbol: 'I2', label: <Current branch={2} />, name: 'branch 2' },
    ],
    cases: [forkCase(4, 6), forkCase(10, 20)],
    kind: 'Conservation of charge',
    by: 'Gustav Kirchhoff, 1845',
    says: 'Whatever current flows into a junction flows out of it again.',
    play: circuit('Slide either contact.'),
  },
  kvl: {
    target: { label: <Volts />, name: 'battery', unit: 'V' },
    quantities: [
      { symbol: 'V1', label: <Volts coil={1} />, name: 'coil 1' },
      { symbol: 'V2', label: <Volts coil={2} />, name: 'coil 2' },
      { symbol: 'V3', label: <Volts coil={3} />, name: 'coil 3' },
    ],
    cases: [loopCase([1, 2, 3]), loopCase([4, 4, 4])],
    kind: 'Conservation of energy',
    by: 'Gustav Kirchhoff, 1845',
    says: 'Walk round any closed loop and the voltage you gain equals the voltage you lose.',
    play: circuit('Tap the battery or slide any contact.'),
  },
  thevenin: {
    target: { label: <Sym q="V" />, name: 'terminals', unit: 'V' },
    quantities: [
      { symbol: 'Vth', label: <Hidden q="V" />, name: 'battery' },
      { symbol: 'I', label: <Sym q="I" />, name: 'current' },
      { symbol: 'Rth', label: <Hidden q="R" />, name: 'coil' },
    ],
    cases: [batteryCase(8), batteryCase(2)],
    kind: 'A theorem',
    by: 'Léon Charles Thévenin, 1883',
    says: 'From its terminals, a box of batteries and steady coils acts like one battery behind one coil.',
    play: circuit('Slide the load.'),
  },
  norton: {
    target: { label: <Sym q="I" />, name: 'load current', unit: 'A' },
    quantities: [
      { symbol: 'IN', label: <Hidden q="I" sub="N" />, name: 'source' },
      { symbol: 'V', label: <Sym q="V" />, name: 'terminals' },
      { symbol: 'RN', label: <Hidden q="R" sub="N" />, name: 'coil' },
    ],
    cases: [steadyCase(4), steadyCase(20)],
    kind: 'A theorem',
    by: 'Edward Norton, 1926',
    says: 'From its terminals, the same box also acts like one steady current source beside one coil.',
    play: circuit('Slide the load, all the way down to plain wire.'),
  },
  momentum: {
    target: { label: <Total />, name: 'total', unit: 'kg·m/s' },
    quantities: [
      { symbol: 'm1', label: <Part q="m" cart={1} />, name: 'mass 1' },
      { symbol: 'v1', label: <Part q="v" cart={1} />, name: 'velocity 1' },
      { symbol: 'm2', label: <Part q="m" cart={2} />, name: 'mass 2' },
      { symbol: 'v2', label: <Part q="v" cart={2} />, name: 'velocity 2' },
    ],
    cases: [crashCase(1, 3, 2, -1), crashCase(4, 2, 1.5, -3)],
    found: 'After it, both carts together carried',
    kind: 'A conservation principle',
    by: 'John Wallis, Christopher Wren and Christiaan Huygens, 1668–69',
    says: 'Add up mass times velocity for everything in a crash. As long as nothing outside pushes, the total is the same before and after.',
    play: (
      <>
        <strong>The track is yours now.</strong> Change anything and launch. The bars move, and the total stays put.
      </>
    ),
  },
  'newton-raphson': {
    target: { label: <Next />, name: 'next guess', unit: '' },
    quantities: [
      { symbol: 'x', label: <Letter q="x" />, name: 'guess' },
      { symbol: 'f', label: <Letter q="f" />, name: 'height' },
      { symbol: 's', label: <Letter q="s" />, name: 'slope' },
    ],
    cases: [lineCase({ spec: ROOT_TWO, start: 2 }), lineCase({ spec: NEWTONS, start: 2 })],
    found: 'The line landed at',
    kind: 'A method, proved to work from a close enough start',
    by: 'Isaac Newton, 1669, and Joseph Raphson, 1690',
    says: 'Follow the straight line that touches the curve down to zero, and start again from there. In most books the slope s is written f′\u2060(x).',
    play: (
      <>
        <strong>The curve is yours now.</strong> Move the start, or change c to hunt for another square root.
      </>
    ),
  },
}

/** What every ending says about its law or method. */
export const FACTS: Record<ConceptId, Pick<Law, 'kind' | 'by' | 'says' | 'play'>> = {
  ...LAWS,
  greedy: {
    kind: 'A method, safe only for some problems',
    by: 'Jack Edmonds, 1971, on when it can be trusted',
    says: 'Take the piece that looks best now, never take it back, and repeat. With coins, the largest first always uses the fewest when each coin divides the next.',
    play: (
      <>
        <strong>The machine is yours now.</strong> Change the coins and the amount, and watch for the red cross. Old British coins are in pence.
      </>
    ),
  },
  dijkstra: {
    kind: 'A proven method',
    by: 'Edsger Dijkstra, 1959',
    says: 'Lock the lowest tag, offer its neighbours a price, and repeat. Each locked price is the cheapest there is, as long as no road has a negative toll.',
    play: (
      <>
        <strong>The map is yours now.</strong> Tap any toll and change it. The method finds the cheapest route again.
      </>
    ),
  },
}
