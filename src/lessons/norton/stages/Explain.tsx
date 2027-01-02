import type { ReactNode } from 'react'
import { CurrentPlot, steadyLine } from '../../../components/boxes/BoxPlot'
import { Hidden } from '../../../components/boxes/Symbols'
import { Sym, Value } from '../../../components/ui/Equation'
import { Kind } from '../../../components/ui/Note'
import { PANEL, panelCurrent, readPanel, readSteady } from '../../../simulations/norton/box'
import { BOX_A, readNetwork } from '../../../simulations/thevenin/box'
import { formatCurrent } from '../../../utils/format'
import { connected, formatVolts } from '../../thevenin/readings'
import { BALANCE, MATCH, SUNLIGHT, THREE_BOXES } from '../lesson'
import { loadName } from '../readings'
import type { StageProps } from './StageProps'

const V = ({ children }: { children: ReactNode }) => <Value q="V">{children} V</Value>
const A = ({ children }: { children: ReactNode }) => <Value q="I">{children} A</Value>
const R = ({ children }: { children: ReactNode }) => <Value q="R">{children} Ω</Value>

const STEPS: { title: string; kind: string; lines?: ReactNode[]; body: string; after?: string }[] = [
  {
    title: 'Where 3 A comes from',
    kind: 'Ohm’s law',
    body: 'Here is box A with its lid off and plain wire across its terminals. The wire holds them at the same voltage, so the 12 Ω coil between them has 0 V and carries nothing. The battery faces only the 6 Ω coil.',
    lines: [
      <>
        <V>18</V> ÷ <R>6</R> = <A>3</A>
      </>,
    ],
    after: 'The 1 A that flowed before is no help. It went through both coils, and the wire has taken one of them out.',
  },
  {
    title: 'Where the missing current goes',
    kind: 'Kirchhoff’s current law with Ohm’s law',
    body: 'Look at the point where the two coils meet. The current arriving from the battery equals the current leaving, through the 12 Ω coil and the load.',
    lines: [
      <>
        (18 − <Sym q="V" />) ÷ 6 = <Sym q="V" /> ÷ 12 + <Sym q="I" />
      </>,
      <>
        <Sym q="I" /> = 3 − <Sym q="V" /> ÷ 4
      </>,
    ],
    after: 'The second line is the first, solved for I. Box A never holds a steady 3 A. It only behaves as if it did, because every volt at its terminals costs the same amount of current.',
  },
  {
    title: 'Why the coil is 4 Ω',
    kind: 'Shortcut for ideal sources',
    body: 'Switch off both sources and measure the resistance between the terminals. A battery that is off holds 0 V, like plain wire. A steady source that is off carries 0 A, like a gap.',
    lines: [
      <>
        (6 × 12) ÷ (6 + 12) = <R>4</R>
      </>,
    ],
    after: 'In box A, the wire leaves the two coils side by side. In your box, the gap leaves only your coil.',
  },
  {
    title: 'Three boxes, one behaviour',
    kind: 'Two forms of one theorem',
    body: 'Box B holds a 12 V battery with its 4 Ω coil in the way. Your box holds a 3 A source with its 4 Ω coil alongside. Through plain wire, box B must give 3 A too.',
    lines: [
      <>
        <V>12</V> ÷ <R>4</R> = <A>3</A>
      </>,
      <>
        <Hidden q="I" sub="N" /> = <Hidden q="V" /> ÷ <Hidden q="R" /> and <Hidden q="R" sub="N" /> = <Hidden q="R" />
      </>,
    ],
    after: 'The battery form is called Thevenin’s theorem. Swapping one form for the other is called source transformation.',
  },
  {
    title: 'When no stand-in fits',
    kind: 'Limit',
    body: 'This solar panel gives 3 A through plain wire and 12 V with nothing connected, just like box A. So its stand-in is 3 A with 4 Ω again. Is it?',
  },
]

export function Explain({ state }: StageProps) {
  const { reason, bench } = state
  const step = STEPS[reason]!
  const load = connected(bench)
  const { voltage, current } = readNetwork(BOX_A, load)
  return (
    <div key={reason} className="animate-enter space-y-4 motion-reduce:animate-none">
      <div>
        <Kind>{step.kind}</Kind>
        <h3 className="text-xl font-semibold">{step.title}</h3>
      </div>
      <p>{step.body}</p>
      {step.lines && (
        <ul className="space-y-2 plate text-xl">
          {step.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
      {step.after && <p>{step.after}</p>}
      {reason === BALANCE && (
        <p>
          On the bench now: <A>3</A> − <V>{formatVolts(voltage)}</V> ÷ <R>4</R> = <A>{formatCurrent(current)}</A>
        </p>
      )}
      {reason === THREE_BOXES && <p>Change the load and watch all six meters. They never disagree.</p>}
      {reason === SUNLIGHT && <Curved load={load} />}
    </div>
  )
}

const CURVE = [0, 2, 4, 6, 7, 8, 8.5, 9, 9.5, 10, 10.4, 10.8, 11.2, 11.5, 11.8, 12].map((voltage) => ({ x: voltage, y: Math.max(0, panelCurrent(voltage)) }))
/** Built the usual way, from the panel's own two end readings. */
const COPY = { amps: readPanel(0).current, coil: PANEL.open / readPanel(0).current }

function Curved({ load }: { load: number | null }) {
  const panel = readPanel(load)
  const copy = readSteady(MATCH, load)
  return (
    <>
      <CurrentPlot
        curves={[
          { name: 'solar panel', points: CURVE, labelAt: { x: 6.3, y: 2.68 } },
          { name: 'stand-in', points: steadyLine('stand-in', COPY)[0]!.points, dashed: true, labelAt: { x: 2.6, y: 1.6 } },
        ]}
        live={{ x: panel.voltage, y: panel.current }}
        summary="Current against voltage. The panel stays near 3 amperes up to about 8 volts, then drops to zero at 12 volts. The stand-in is a straight line between the same two ends."
      />
      <p>
        With {loadName(load)}, the panel gives <A>{formatCurrent(panel.current)}</A> and its stand-in <A>{formatCurrent(copy.current)}</A>.
        They agree only at the two ends. Move the load to see.
      </p>
      <p>
        A straight line can’t follow a curve. The theorem needs every resistance inside to keep its voltage and current in
        proportion, and the cells of a panel don’t. Below about 8 V, though, a panel alone is close to a steady source.
      </p>
      <p className="text-sm text-muted">Simplified model of 20 cells in steady light, with no losses in the wiring.</p>
    </>
  )
}
