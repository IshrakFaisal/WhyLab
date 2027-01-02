import type { ReactNode } from 'react'
import { LiveLoop, Volts } from '../../../components/loop/Symbols'
import { Value } from '../../../components/ui/Equation'
import { Kind } from '../../../components/ui/Note'
import { inducedLoop, readLoop } from '../../../simulations/kvl/loop'
import { formatCurrent } from '../../../utils/format'
import { MAGNET_REASON } from '../lesson'
import { formatVolts } from '../readings'
import type { StageProps } from './StageProps'

export function Explain({ state }: StageProps) {
  const { reason, bench, fluxRate } = state
  const { supply, current, drops } = readLoop(bench)
  const volts = (value: number) => <Value q="V">{formatVolts(value)} V</Value>

  const steps: { title: string; kind: string; line?: ReactNode; body: string }[] = [
    {
      title: 'A volt is energy for each coulomb',
      kind: 'Definition',
      line: (
        <>
          <Volts /> = {volts(supply)} = {formatVolts(supply)} joules per coulomb
        </>
      ),
      body: 'Every coulomb that goes round collects this much energy in the battery. The drawing now shows that energy. In each coil, some of it turns into heat.',
    },
    {
      title: 'Each point has one level',
      kind: 'Property of steady electric fields',
      line: <>same point = same voltage</>,
      body: 'Think of height on a hill. Your height depends on where you stand, not on the path you took. In a steady electric field, voltage works the same way.',
    },
    {
      title: 'So a round trip changes nothing',
      kind: 'Result',
      body: 'Come back to your starting point and you are back at your starting level. Each coulomb spends in the coils exactly what it collected in the battery. Energy is conserved.',
    },
    {
      title: 'Why the shares differ',
      kind: 'Kirchhoff’s current law with Ohm’s law',
      body: 'The loop has no forks, so the same current flows through every coil. Ohm’s law then gives each coil its own drop. Kirchhoff’s voltage law says only that the drops must add up to the battery.',
    },
    {
      title: 'When the walk doesn’t close',
      kind: 'Limit',
      body: 'This loop has no battery. It surrounds a magnet instead. Move the slider under the bench to make the field change.',
    },
  ]
  const step = steps[reason]!

  return (
    <>
      {reason === 0 && <p>Your rule fits every circuit you built. Now see why it has to.</p>}
      {reason > 0 && reason < 3 && (
        <ol className="space-y-2" aria-label="Links so far">
          {steps.slice(0, reason).map((earlier) => (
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
        {reason === 2 && (
          <div className="plate">
            <LiveLoop supply={supply} drops={drops} />
          </div>
        )}
        {reason === 3 && (
          <ul className="space-y-1.5 text-lg">
            {bench.coils.map((ohms, i) => (
              <li key={i}>
                <Volts coil={(i + 1) as 1 | 2 | 3} /> = <Value q="I">{formatCurrent(current)} A</Value> × <Value q="R">{ohms} Ω</Value> = {volts(drops[i]!)}
              </li>
            ))}
          </ul>
        )}
        {reason === MAGNET_REASON && <Induced rate={fluxRate} />}
      </div>
    </>
  )
}

function Induced({ rate }: { rate: number }) {
  const { drops } = inducedLoop(rate)
  const volts = (value: number) => <Value q="V">{formatVolts(value)} V</Value>
  if (rate === 0) return <p>While the field is steady, nothing flows and both meters read zero. The law holds.</p>
  return (
    <>
      <p className="text-lg font-medium">
        {volts(drops[0])} + {volts(drops[1])} = {volts(rate)} induced
      </p>
      <p>
        Both coils drop voltage in the same direction, with no battery to lift you back. Counting only the coils, the
        walk ends {formatVolts(rate)}&nbsp;V below its start.
      </p>
      <p>
        A changing magnetic field pushes charge all the way round the loop. That is <strong>Faraday’s law</strong>. Count
        the induced voltage as a rise, and the sum is zero again. Energy is still conserved, because whatever changes
        the field supplies it.
      </p>
      <p className="text-sm text-muted">The values are chosen for easy numbers. Each meter stays on its own side of the magnet.</p>
    </>
  )
}
