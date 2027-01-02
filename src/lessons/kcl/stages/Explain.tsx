import type { ReactNode } from 'react'
import { Plot } from '../../../components/graphs/Plot'
import { Current, LiveFork } from '../../../components/junction/Symbols'
import { Value } from '../../../components/ui/Equation'
import { Kind } from '../../../components/ui/Note'
import { CHARGING_TIME, chargingAt, readJunction } from '../../../simulations/kcl/junction'
import { formatCurrent } from '../../../utils/format'
import { CAPACITOR_REASON } from '../lesson'
import type { StageProps } from './StageProps'

const TIME_X = { label: 'Time (s)', max: CHARGING_TIME, ticks: [0, 2, 4, 6, 8] }
const CURRENT_Y = { label: 'Current (A)', max: 3, ticks: [0, 1, 2, 3] }
const TIMES = Array.from({ length: 81 }, (_, i) => i / 10)

export function Explain({ state }: StageProps) {
  const { reason, bench, seconds } = state
  const live = readJunction(bench)
  const [main, first, second] = [live.main, live.first, live.second].map(formatCurrent) as [string, string, string]

  const steps: { title: string; kind: string; line?: ReactNode; body: string }[] = [
    {
      title: 'Current counts charge going past',
      kind: 'Definition',
      line: (
        <>
          <Current /> = <Value q="I">{main} A</Value> = {main} coulombs each second
        </>
      ),
      body: 'One ampere is about six billion billion electrons going past every second. The dashed lines in the magnified fork do the counting.',
    },
    {
      title: 'Charge never appears or vanishes',
      kind: 'Conservation principle',
      line: <>charge in = charge out + charge that stays</>,
      body: 'No experiment has ever caught charge being created or destroyed. So every electron that reaches the fork must either leave it or stay there.',
    },
    {
      title: 'A plain fork can’t hold charge',
      kind: 'Approximation, for steady circuits',
      line: <>charge that stays ≈ 0</>,
      body: 'Electrons repel each other. If even a tiny crowd built up at the fork, it would push back on the ones arriving and hurry the others out. Balance returns almost at once.',
    },
    {
      title: 'Join the links',
      kind: 'Result',
      body: 'Nothing stays, so what arrives each second must leave each second. Ohm’s law sets each branch on its own, 12 V divided by its resistance. This law then fixes the main current.',
    },
    {
      title: 'When charge does pile up',
      kind: 'Limit',
      body: 'A capacitor is a pair of plates built to hold charge. Attach one to the junction, then press Play on the bench.',
    },
  ]
  const step = steps[reason]!

  return (
    <>
      {reason === 0 && <p>Your rule fits the readings. Now see why it has to. Keep using the bench as you go.</p>}
      {reason > 0 && reason < CAPACITOR_REASON && (
        <ol className="space-y-2" aria-label="Links so far">
          {steps.slice(0, Math.min(reason, 3)).map((earlier) => (
            <li key={earlier.title} className="border-b border-line pb-2 text-[15px] text-muted">
              {earlier.line}
            </li>
          ))}
        </ol>
      )}
      <div key={reason} className="animate-enter space-y-3 motion-reduce:animate-none">
        <div>
          <Kind>{step.kind}</Kind>
          <h3 className="text-xl font-semibold">{step.title}</h3>
        </div>
        {step.line && <p className="text-lg font-medium">{step.line}</p>}
        <p>{step.body}</p>
        {reason === 3 && (
          <div className="plate">
            <LiveFork main={main} first={first} second={second} />
          </div>
        )}
        {reason === CAPACITOR_REASON && <Charging seconds={seconds} />}
      </div>
    </>
  )
}

function Charging({ seconds }: { seconds: number }) {
  const { arriving, leaving, storing } = chargingAt(seconds)
  // Taken from the rounded figures, so the line adds up as shown.
  const stored = Number(arriving.toFixed(2)) - Number(leaving.toFixed(2))
  return (
    <>
      <Plot
        x={TIME_X}
        y={CURRENT_Y}
        summary="Current against time. The current arriving falls from 3 amperes and the current leaving rises from 0, until both settle at 0.75 amperes."
        curves={[
          { name: 'arriving', labelAt: { x: 1.5, y: 2 }, points: TIMES.map((t) => ({ x: t, y: chargingAt(t).arriving })) },
          { name: 'leaving', dashed: true, labelAt: { x: 2, y: 0.22 }, points: TIMES.map((t) => ({ x: t, y: chargingAt(t).leaving })) },
        ]}
        live={{ x: seconds, y: arriving }}
      />
      <p className="text-lg font-medium">
        <span className="sr-only">Arriving equals leaving plus stored: </span>
        <Value q="I">{arriving.toFixed(2)} A</Value> = <Value q="I">{leaving.toFixed(2)} A</Value> +{' '}
        <Value q="I">{stored.toFixed(2)} A</Value> stored
      </p>
      <p>
        {seconds < 0.05
          ? 'At the start, charge arrives but none leaves. The simple rule fails.'
          : storing > 0.02
            ? 'Arriving and leaving still differ. Count the current being stored, and they balance at every moment.'
            : 'The capacitor is almost full. Hardly anything is stored now, so the simple rule works again.'}{' '}
        Charge is conserved throughout.
      </p>
    </>
  )
}
