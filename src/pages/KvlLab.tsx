import { useState } from 'react'
import { Bars } from '../components/graphs/Bars'
import { LoopBench } from '../components/loop/LoopBench'
import { LoopTable } from '../components/loop/LoopTable'
import { LiveLoop } from '../components/loop/Symbols'
import { Button } from '../components/ui/Button'
import { LabLayout } from '../components/ui/LabLayout'
import { UNLOCKED } from '../lessons/kvl/lesson'
import { addReading, formatVolts, hasReading, type Reading, takeReading } from '../lessons/kvl/readings'
import { type LoopSettings, readLoop } from '../simulations/kvl/loop'
import { knowsLawOf } from '../utils/progress'

/** The loop bench with every control free. The law appears only once the student has found it in the lesson. */
export function KvlLab() {
  const [settings, setSettings] = useState<LoopSettings>({ cells: 8, coils: [2, 4, 6], closed: true })
  const [readings, setReadings] = useState<Reading[]>([])
  const [knowsLaw] = useState(() => knowsLawOf('kvl'))
  const { supply, current, drops, gap } = readLoop(settings)
  const recorded = current > 0 && hasReading(readings, takeReading(settings))

  return (
    <LabLayout bench={<LoopBench settings={settings} onChange={(changes) => setSettings((now) => ({ ...now, ...changes }))} unlocked={UNLOCKED} />}>
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Nothing is locked. Change the battery, the coils and the switch, and record what you find.</p>
        </div>
        {knowsLaw && settings.closed && (
          <div className="plate">
            <LiveLoop supply={supply} drops={drops} />
          </div>
        )}
        <Bars
          unit="V"
          max={12}
          format={formatVolts}
          rows={[
            { label: 'Battery', parts: [supply] },
            ...drops.map((volts, i) => ({ label: `Coil ${i + 1}`, parts: [volts] })),
            { label: 'Switch', parts: [gap] },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <Button disabled={current === 0 || recorded} onClick={() => setReadings(addReading(readings, takeReading(settings)))}>
            {recorded ? 'Recorded' : 'Record the voltages'}
          </Button>
          <Button variant="quiet" disabled={readings.length === 0} onClick={() => setReadings([])}>
            Clear
          </Button>
        </div>
        {readings.length > 0 && <LoopTable readings={readings} />}
        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this bench assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Each cell holds 1.5 V however much current it supplies. A real one would sag.</li>
            <li>Meters, wires and the closed switch have no effect of their own. Each coil is 1 Ω per centimetre, hot or cold.</li>
            <li>No changing magnetic field passes through the loop.</li>
            <li>Meters round to 0.01 V, so a sum can look that far out.</li>
            <li>The glow, the electrons and the walking marker are illustrations.</li>
          </ul>
        </details>
        <p>
          Think you have a rule?{' '}
          <a href="#/kvl/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
