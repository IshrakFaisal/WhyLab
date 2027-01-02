import type { ReactNode } from 'react'
import { BoxPlot, lineOf } from '../../../components/boxes/BoxPlot'
import { Choices } from '../../../components/ui/Choices'
import { Sym, Value } from '../../../components/ui/Equation'
import { Kind } from '../../../components/ui/Note'
import { BOX_A, HOT_BOX, readHotNetwork, readNetwork, readStandIn } from '../../../simulations/thevenin/box'
import { formatCurrent } from '../../../utils/format'
import { BALANCE, type Fit, fittedStandIn, TUNGSTEN } from '../lesson'
import { connected, formatVolts } from '../readings'
import type { StageProps } from './StageProps'

const V = ({ children }: { children: ReactNode }) => <Value q="V">{children} V</Value>
const A = ({ children }: { children: ReactNode }) => <Value q="I">{children} A</Value>
const R = ({ children }: { children: ReactNode }) => <Value q="R">{children} Ω</Value>

const STEPS: { title: string; kind: string; lines?: ReactNode[]; body: string; after?: string }[] = [
  {
    title: 'Neither number is in the box',
    kind: 'What box A holds',
    body: 'Here is box A with its lid off: an 18 V battery, a 6 Ω coil in the battery’s way, and a 12 Ω coil across the terminals. So where do 12 V and 4 Ω come from?',
  },
  {
    title: 'Where 12 V comes from',
    kind: 'Ohm’s law with Kirchhoff’s voltage law',
    body: 'Unplug the load, and current still goes round inside the box.',
    lines: [
      <>
        <V>18</V> ÷ (<R>6</R> + <R>12</R>) = <A>1</A>
      </>,
      <>
        <A>1</A> × <R>12</R> = <V>12</V>
      </>,
    ],
    after: 'The terminals sit at the two ends of the 12 Ω coil, so they show its voltage and not the battery’s.',
  },
  {
    title: 'Where the straight line comes from',
    kind: 'Kirchhoff’s current law with Ohm’s law',
    body: 'Look at the point where the two coils meet. The current arriving from the battery equals the current leaving, through the 12 Ω coil and the load.',
    lines: [
      <>
        (18 − <Sym q="V" />) ÷ 6 = <Sym q="V" /> ÷ 12 + <Sym q="I" />
      </>,
      <>
        <Sym q="V" /> = 12 − <Sym q="I" /> × 4
      </>,
    ],
    after: 'The second line is the first, solved for V. Each part inside follows a straight line, so the whole box must too. That is why the theorem works for any network of ideal batteries and resistors.',
  },
  {
    title: 'A quick way to the 4 Ω',
    kind: 'Shortcut for ideal batteries',
    body: 'Swap the battery for plain wire and measure the resistance between the terminals. Current entering there can go through either coil, so they sit side by side.',
    lines: [
      <>
        (6 × 12) ÷ (6 + 12) = <R>4</R>
      </>,
    ],
    after: 'Adding them to get 18 Ω is the usual mistake. Wire can take the battery’s place because an ideal battery has no resistance of its own.',
  },
  {
    title: 'When no stand-in fits',
    kind: 'Limit',
    body: 'This box holds only a battery and one coil, but the coil is tungsten. It resists more as current heats it.',
  },
]

export function Explain({ state, dispatch }: StageProps) {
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
          On the bench now: <V>12</V> − <A>{formatCurrent(current)}</A> × <R>4</R> = <V>{formatVolts(voltage)}</V>
        </p>
      )}
      {reason === TUNGSTEN && <Curved fit={state.fit} load={load} onFit={(fit) => dispatch({ type: 'fit', fit })} />}
    </div>
  )
}

const CURVE = [null, 40, 20, 12, 8, 6, 5, 4, 3, 2.5, 2, 1.5, 1, 0.6, 0.3, 0.1].map((load) => {
  const { voltage, current } = readHotNetwork(HOT_BOX, load)
  return { x: current, y: voltage }
})
const FITS: { value: Fit; label: string }[] = [
  { value: 'light', label: 'None and 20 Ω' },
  { value: 'heavy', label: '2 Ω and 1 Ω' },
]

function Curved({ fit, load, onFit }: { fit: Fit; load: number | null; onFit: (fit: Fit) => void }) {
  const standIn = fittedStandIn(fit)
  const box = readHotNetwork(HOT_BOX, load)
  const copy = readStandIn(standIn, load)
  return (
    <>
      <Choices legend="Build a stand-in from its readings with a load of:" layout="grid grid-cols-2 gap-2" options={FITS} value={fit} onChange={onFit} />
      <BoxPlot
        curves={[
          { name: 'tungsten box', points: CURVE, labelAt: { x: 0.35, y: 1.6 } },
          { name: 'stand-in', points: lineOf(standIn), dashed: true, labelAt: fit === 'light' ? { x: 1.9, y: 5.2 } : { x: 0.9, y: 10.4 } },
        ]}
        live={{ x: box.current, y: box.voltage }}
        summary={`Voltage against current. The tungsten box follows a curve, and the stand-in a straight line. They meet only near the two readings used.`}
      />
      <p>
        {load === null ? 'With nothing connected' : `With a ${load} Ω load`}, the box gives <V>{formatVolts(box.voltage)}</V> and its stand-in{' '}
        <V>{formatVolts(copy.voltage)}</V>. Move the load to see where they part.
      </p>
      <p>
        No straight line can follow a curve. The theorem needs every part to keep its voltage and current in proportion.
        Engineers still use a stand-in for such parts, but only for small changes around one working point.
      </p>
      <p className="text-sm text-muted">Simplified model: resistance rises 5% for each watt the coil would give off cold.</p>
    </>
  )
}
