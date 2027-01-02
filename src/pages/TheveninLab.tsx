import { useState } from 'react'
import { BoxBench } from '../components/boxes/BoxBench'
import { boxLine, BoxPlot, WIDE_AXES } from '../components/boxes/BoxPlot'
import { LiveStandIn } from '../components/boxes/Symbols'
import { Button } from '../components/ui/Button'
import { Choices } from '../components/ui/Choices'
import { LabLayout } from '../components/ui/LabLayout'
import { ValueSlider } from '../components/ValueSlider'
import { type BoxSettings, type Build, connected, type Reading, standInOf } from '../lessons/thevenin/readings'
import { CELL_VOLTAGE } from '../simulations/ohms-law/bench'
import { BOX_A, type Network, readNetwork, theveninOf } from '../simulations/thevenin/box'
import { knowsLawOf } from '../utils/progress'

const EVERYTHING = { load: true, closed: true, build: true }

/** Both boxes with every part free. The theorem appears only once the student has found it in the lesson. */
export function TheveninLab() {
  const [settings, setSettings] = useState<BoxSettings>({ load: 6, closed: true })
  const [network, setNetwork] = useState<Network>(BOX_A)
  const [build, setBuild] = useState<Build>({ cells: 4, coil: 6 })
  const [readings, setReadings] = useState<Reading[]>([])
  const [lid, setLid] = useState<'on' | 'off'>('off')
  const [knowsLaw] = useState(() => knowsLawOf('thevenin'))
  const load = connected(settings)
  const { voltage, current } = readNetwork(network, load)
  const recorded = readings.some((r) => r.load === load)
  // Readings belong to one box, so changing its parts starts a new set.
  const rebuild = (changes: Partial<Network>) => {
    setNetwork((now) => ({ ...now, ...changes }))
    setReadings([])
  }

  return (
    <LabLayout
      bench={
        <BoxBench
          settings={settings}
          onChange={(changes) => setSettings((now) => ({ ...now, ...changes }))}
          onBuild={(changes) => setBuild((now) => ({ ...now, ...changes }))}
          unlocked={EVERYTHING}
          boxes={[
            { name: 'Box A', contents: { kind: 'network', network }, sealed: lid === 'on' },
            { name: 'Your box', contents: { kind: 'build', build }, editable: true },
          ]}
        />
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Put anything in box A, then build a box that behaves the same. Close the lid and hand it to a friend.</p>
        </div>
        <Choices
          legend="Box A’s lid:"
          layout="grid grid-cols-2 gap-2"
          options={[
            { value: 'off', label: 'Off' },
            { value: 'on', label: 'On' },
          ]}
          value={lid}
          onChange={setLid}
        />
        {lid === 'off' && (
          <div className="space-y-3">
            <ValueSlider label="Battery" unit="V" unitName="volts" min={CELL_VOLTAGE} max={18} step={CELL_VOLTAGE} value={network.cells * CELL_VOLTAGE} onChange={(value) => rebuild({ cells: value / CELL_VOLTAGE })} />
            <ValueSlider label="Coil in the battery’s way" unit="Ω" unitName="ohms" min={3} max={12} step={1} value={network.series} onChange={(series) => rebuild({ series })} />
            <ValueSlider label="Coil across the terminals" unit="Ω" unitName="ohms" min={1} max={12} step={1} value={network.shunt} onChange={(shunt) => rebuild({ shunt })} />
          </div>
        )}
        {knowsLaw && lid === 'off' && (
          <div className="plate">
            <LiveStandIn standIn={theveninOf(network)} voltage={voltage} current={current} />
          </div>
        )}
        <BoxPlot
          axes={WIDE_AXES}
          readings={readings}
          curves={boxLine('your box', standInOf(build), WIDE_AXES)}
          live={{ x: current, y: voltage }}
          summary={`Voltage against current for box A, with ${readings.length} ${readings.length === 1 ? 'reading' : 'readings'} recorded, and the line of your box.`}
        />
        <div className="flex flex-wrap gap-2">
          <Button disabled={recorded} onClick={() => setReadings([...readings, { load, voltage, current }])}>
            {recorded ? 'Recorded' : 'Record box A'}
          </Button>
          <Button variant="quiet" disabled={readings.length === 0} onClick={() => setReadings([])}>
            Clear
          </Button>
        </div>
        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this bench assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Each cell holds 1.5 V however much current it supplies. A real one has some resistance of its own.</li>
            <li>Every coil keeps the same resistance, hot or cold. Meters, wires and closed switches have no effect.</li>
            <li>Your box uses whole cells and whole ohms, so it can’t match every box A exactly.</li>
            <li>The glow and the electrons are illustrations. Their speed on screen is proportional to the current.</li>
          </ul>
        </details>
        <p>
          Think you have a rule?{' '}
          <a href="#/thevenin/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
