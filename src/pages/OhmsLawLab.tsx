import { useState } from 'react'
import { Bench } from '../components/bench/Bench'
import { Plot } from '../components/graphs/Plot'
import { VOLTAGE_Y } from '../components/graphs/PredictionPlot'
import { Button } from '../components/ui/Button'
import { Choices } from '../components/ui/Choices'
import { LiveLaw } from '../components/ui/Equation'
import { LabLayout } from '../components/ui/LabLayout'
import { ReadingsTable } from '../components/ui/ReadingsTable'
import { takeReading } from '../lessons/ohms-law/lesson'
import { addReading, type Reading, seriesByLength } from '../lessons/ohms-law/readings'
import { CURRENT_X } from '../lessons/ohms-law/stages/Explain'
import { type BenchSettings, type Material, readBench } from '../simulations/ohms-law/bench'
import { formatCurrent, formatResistance } from '../utils/format'
import { knowsLawOf } from '../utils/progress'

const EVERYTHING = { cells: true, length: true, closed: true }
const LENGTH_X = { label: 'Coil length (cm)', max: 20, ticks: [0, 5, 10, 15, 20] }
const CURRENT_Y = { label: 'Current (A)', max: 4, ticks: [0, 1, 2, 3, 4] }

/** The bench with nothing locked. The law only appears here once the student has found it in the lesson. */
export function OhmsLawLab() {
  const [settings, setSettings] = useState<BenchSettings>({ cells: 4, length: 10, closed: true, material: 'nichrome' })
  const [readings, setReadings] = useState<Reading[]>([])
  const [graph, setGraph] = useState<'voltage' | 'length'>('voltage')
  const [knowsLaw] = useState(() => knowsLawOf('ohms-law'))
  const live = readBench(settings)
  const series = seriesByLength(readings)

  return (
    <LabLayout
      bench={
        <Bench settings={settings} onChange={(changes) => setSettings((now) => ({ ...now, ...changes }))} unlocked={EVERYTHING} showOhms={knowsLaw} />
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Nothing is locked. Try anything, record what you find, and look for patterns.</p>
        </div>
        {knowsLaw && (
          <div className="plate">
            <LiveLaw voltage={live.voltage.toFixed(1)} current={formatCurrent(live.current)} resistance={formatResistance(live.resistance)} />
          </div>
        )}
        <Choices
          legend="Wind the coil from:"
          layout="grid grid-cols-2 gap-2"
          options={[
            { value: 'nichrome', label: 'Nichrome' },
            { value: 'tungsten', label: 'Tungsten' },
          ]}
          value={settings.material}
          onChange={(material: Material) => setSettings((now) => ({ ...now, material }))}
        />
        <div>
          <Choices
            legend="Plot:"
            layout="mb-3 grid grid-cols-2 gap-2"
            options={[
              { value: 'voltage', label: 'Voltage, current' },
              { value: 'length', label: 'Current, length' },
            ]}
            value={graph}
            onChange={setGraph}
          />
          {graph === 'voltage' ? (
            <Plot
              x={CURRENT_X}
              y={VOLTAGE_Y}
              summary={`Voltage against current, ${readings.length} readings recorded.`}
              series={series.map((s) => ({
                name: `${s.length} cm${s.material === 'tungsten' ? ' W' : ''}`,
                points: s.readings.map((r) => ({ x: r.current, y: r.voltage })),
              }))}
              live={{ x: live.current, y: live.voltage }}
            />
          ) : (
            <Plot
              x={LENGTH_X}
              y={CURRENT_Y}
              summary={`Current against coil length, ${readings.length} readings recorded.`}
              series={[...new Set(readings.map((r) => r.voltage))].map((voltage) => ({
                name: `${voltage} V`,
                points: readings.filter((r) => r.voltage === voltage).map((r) => ({ x: r.length, y: r.current })),
              }))}
              live={{ x: settings.length, y: live.current }}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={live.current === 0} onClick={() => setReadings(addReading(readings, takeReading(settings)))}>
            Record {live.voltage.toFixed(1)} V, {formatCurrent(live.current)} A
          </Button>
          <Button variant="quiet" disabled={readings.length === 0} onClick={() => setReadings([])}>
            Clear
          </Button>
        </div>
        {readings.length > 0 && <ReadingsTable series={series} />}
        <ModelNotes />
        <p>
          Think you have a rule? <a href="#/ohms-law/truth-map" className="font-semibold underline underline-offset-4">Test it on the Truth Map</a>.
        </p>
      </div>
    </LabLayout>
  )
}

function ModelNotes() {
  return (
    <details className="border-y border-line py-3 text-[15px]">
      <summary className="min-h-8 cursor-pointer font-semibold">What this bench assumes</summary>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>Meters, wires, switch and battery are ideal: they have no resistance of their own to account for.</li>
        <li>Nichrome's resistance is treated as constant. Tungsten's rises 5% for each watt the cold coil would give off at that current.</li>
        <li>The glow and the view inside the wire are illustrations. Atom and electron sizes are not to scale.</li>
        <li>
          Electron speed on screen is proportional to the current. Real electrons drift at around a millimetre per
          second or less, far slower than their random motion.
        </li>
      </ul>
    </details>
  )
}
