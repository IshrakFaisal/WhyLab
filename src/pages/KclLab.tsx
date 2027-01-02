import { useState } from 'react'
import { Bars } from '../components/graphs/Bars'
import { ForkTable } from '../components/junction/ForkTable'
import { JunctionBench } from '../components/junction/JunctionBench'
import { LiveFork } from '../components/junction/Symbols'
import { Button } from '../components/ui/Button'
import { LabLayout } from '../components/ui/LabLayout'
import { addReading, hasReading, type Reading, takeReading } from '../lessons/kcl/readings'
import { type JunctionSettings, readJunction } from '../simulations/kcl/junction'
import { formatCurrent } from '../utils/format'
import { knowsLawOf } from '../utils/progress'

const EVERYTHING = { first: true, second: true, closed: true, joined: true }

/** The two-branch bench with both coils and switches free. The law appears only once the student has found it in the lesson. */
export function KclLab() {
  const [settings, setSettings] = useState<JunctionSettings>({ cells: 8, first: 10, second: 20, closed: true, joined: true })
  const [readings, setReadings] = useState<Reading[]>([])
  const [knowsLaw] = useState(() => knowsLawOf('kcl'))
  const live = readJunction(settings)
  const recordable = settings.joined && live.main > 0
  const recorded = recordable && hasReading(readings, takeReading(settings))

  return (
    <LabLayout
      bench={
        <JunctionBench settings={settings} onChange={(changes) => setSettings((now) => ({ ...now, ...changes }))} unlocked={EVERYTHING} counts />
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Move both coils, use both switches, and record what you find.</p>
        </div>
        {knowsLaw && (
          <div className="plate">
            <LiveFork main={formatCurrent(live.main)} first={formatCurrent(live.first)} second={formatCurrent(live.second)} />
          </div>
        )}
        <Bars
        unit="A"
        format={formatCurrent}
          max={8}
          rows={[
            { label: 'Main', parts: [live.main] },
            { label: 'Branch 1', parts: [live.first] },
            { label: 'Branch 2', parts: [live.second] },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <Button disabled={!recordable || recorded} onClick={() => setReadings(addReading(readings, takeReading(settings)))}>
            {recorded ? 'Recorded' : 'Record all four meters'}
          </Button>
          <Button variant="quiet" disabled={readings.length === 0} onClick={() => setReadings([])}>
            Clear
          </Button>
        </div>
        {readings.length > 0 && <ForkTable readings={readings} last={{ heading: 'Return', value: (r) => formatCurrent(r.returning) }} />}
        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this bench assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>The battery holds 12 V however much current it supplies. A real one would sag.</li>
            <li>Meters, wires and switches have no resistance of their own. Each coil is 1 Ω per centimetre, hot or cold.</li>
            <li>Meters round to 0.001 A, so a sum can look that far out.</li>
            <li>The currents are steady. Nothing here stores charge.</li>
            <li>The glow and the magnified fork are illustrations. One dot stands for an enormous number of electrons.</li>
          </ul>
        </details>
        <p>
          Think you have a rule?{' '}
          <a href="#/kcl/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
