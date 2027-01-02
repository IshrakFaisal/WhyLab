import type { ReactNode } from 'react'
import { Plot } from '../../../components/graphs/Plot'
import { VOLTAGE_Y } from '../../../components/graphs/PredictionPlot'
import { Choices } from '../../../components/ui/Choices'
import { LiveLaw, Sym, Value } from '../../../components/ui/Equation'
import { Kind } from '../../../components/ui/Note'
import { type Material, readBench, TUNGSTEN_PER_WATT } from '../../../simulations/ohms-law/bench'
import { heatedCurrent, idealVoltage } from '../../../simulations/ohms-law/model'
import { formatCurrent, formatQuantity, formatResistance } from '../../../utils/format'
import { LAST_REASON } from '../lesson'
import type { StageProps } from './StageProps'

export const CURRENT_X = { label: 'Current (A)', max: 4, ticks: [0, 1, 2, 3, 4] }

export function Explain({ state, dispatch }: StageProps) {
  const { reason, bench } = state
  const live = readBench(bench)
  const volts = live.voltage.toFixed(1)
  const amps = formatCurrent(live.current)

  const steps: { title: string; kind: string; line?: ReactNode; body: ReactNode }[] = [
    {
      title: 'The battery pushes on every centimetre',
      kind: 'Definition',
      line: (
        <>
          push per cm = <Value q="V">{volts} V</Value> ÷ {bench.length} cm = {formatQuantity(live.voltsPerCm)} V/cm
        </>
      ),
      body: 'The battery’s voltage is shared along the coil. Slide the contact out: the amber slope gets gentler, and each electron feels a weaker push.',
    },
    {
      title: 'The push makes electrons drift',
      kind: 'Measured behaviour of metals',
      line: <>drift speed ∝ push per cm</>,
      body: 'Electrons bounce in every direction off the vibrating atoms. The push adds a slow drift on top. At a steady temperature, twice the push gives twice the drift.',
    },
    {
      title: 'Current counts the charge going past',
      kind: 'Definition, and charge conservation',
      line: (
        <>
          <Sym q="I" /> ∝ drift speed
        </>
      ),
      body: 'Watch the dashed line inside the wire. Faster drift carries more charge across it each second. Charge is never used up, so the current is the same all the way round the loop.',
    },
    {
      title: 'Join the links',
      kind: 'Result',
      body: 'Current grows with voltage and shrinks with length. Resistance packs the wire’s part into one number: for this coil, 1 Ω for each centimetre.',
    },
    {
      title: 'Where the rule stops working',
      kind: 'Limit',
      body: 'The links hold only if the metal stays the same. Nichrome barely changes when hot. Tungsten, used in old light bulbs, resists more as it heats.',
    },
  ]
  const step = steps[reason]!

  return (
    <>
      {reason === 0 && <p>Your rule fits the readings. Now see why, one link at a time. Keep using the bench as you go.</p>}
      {reason > 0 && <ol className="space-y-2" aria-label="Links so far">
        {steps.slice(0, Math.min(reason, 3)).map((earlier) => (
          <li key={earlier.title} className="border-b border-line pb-2 text-[15px] text-muted">
            {earlier.line}
          </li>
        ))}
      </ol>}

      <div key={reason} aria-live="polite" className="animate-enter space-y-3 motion-reduce:animate-none">
        <div>
          <Kind>{step.kind}</Kind>
          <h3 className="text-xl font-semibold">{step.title}</h3>
        </div>
        {step.line && <p className="text-lg font-medium">{step.line}</p>}
        <p>{step.body}</p>
        {reason === 3 && (
          <>
            <p className="text-lg font-medium">
              <Sym q="R" /> = 1 Ω/cm × {bench.length} cm = <Value q="R">{formatResistance(live.resistance)} Ω</Value>
            </p>
            <div className="plate">
              <LiveLaw voltage={volts} current={amps} resistance={formatResistance(live.resistance)} />
            </div>
          </>
        )}
        {reason === LAST_REASON && (
          <>
            <Choices
              legend="Wind the coil from:"
              layout="grid grid-cols-2 gap-2"
              options={[
                { value: 'nichrome', label: 'Nichrome' },
                { value: 'tungsten', label: 'Tungsten' },
              ]}
              value={bench.material}
              onChange={(material: Material) => dispatch({ type: 'bench', changes: { material } })}
            />
            <MaterialPlot length={bench.length} live={{ x: live.current, y: live.voltage }} />
            <p>
              {bench.material === 'nichrome'
                ? 'Change the battery: the point stays on the straight line.'
                : `Now it sits on the curve. Here the hot coil has ${formatResistance(live.resistance)} Ω, not ${bench.length} Ω. Ohm's law no longer describes this coil with one fixed R, but charge and energy are still conserved.`}
            </p>
            <p className="text-sm text-muted">
              Simplified tungsten model: resistance rises 5% for each watt the cold coil would
              give off at that current.
            </p>
          </>
        )}
      </div>
    </>
  )
}

/** The straight line of a steady resistor against tungsten's curve, from the same models as the bench. */
export function MaterialPlot({ length, live }: { length: number; live: { x: number; y: number } }) {
  const voltages = Array.from({ length: 25 }, (_, i) => i / 2)
  return (
    <Plot
      x={CURRENT_X}
      y={VOLTAGE_Y}
      summary={`Voltage against current for ${length} centimetres of coil. Nichrome gives a straight line. Tungsten curves upwards, passing less current at high voltage.`}
      curves={[
        {
          name: 'nichrome',
          dashed: true,
          points: [0, 12 / length].map((current) => ({ x: current, y: idealVoltage(current, length) })),
        },
        { name: 'tungsten', points: voltages.map((y) => ({ x: heatedCurrent(y, length, TUNGSTEN_PER_WATT), y })) },
      ]}
      live={live}
    />
  )
}
