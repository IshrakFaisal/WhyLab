import { MEASURE_X, VOLTAGE_Y } from '../../../components/graphs/PredictionPlot'
import { Plot } from '../../../components/graphs/Plot'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { readBench } from '../../../simulations/ohms-law/bench'
import { formatCurrent } from '../../../utils/format'
import { FIRST_COIL, FIRST_SET, firstSetDone, SECOND_COIL, SECOND_SET, secondSetDone } from '../lesson'
import { type Reading, seriesByLength } from '../readings'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { bench, readings, prediction } = state
  const live = readBench(bench)
  const count = (length: number, most: number) => Math.min(most, readings.filter((r) => r.length === length).length)
  const first = firstSetDone(state)
  const second = secondSetDone(state)
  const recorded = readings.some((r) => r.voltage === live.voltage && r.length === bench.length)
  const fullBattery = (length: number) => readings.find((r) => r.length === length && r.voltage === 12)

  return (
    <>
      <p>Set the battery, then record what the meters say.</p>
      <Button
        className="max-lg:sticky max-lg:bottom-3 max-lg:z-1"
        onClick={() => dispatch({ type: 'record' })}
        disabled={live.current === 0 || recorded}>
        {recorded ? 'Recorded' : `Record ${live.voltage.toFixed(1)} V, ${formatCurrent(live.current)} A`}
      </Button>
      <Plot
        x={MEASURE_X}
        y={VOLTAGE_Y}
        summary={`Voltage against current, ${readings.length} readings recorded.`}
        series={seriesByLength(readings).map((s) => ({
          name: `${s.length} cm`,
          points: s.readings.map((r) => ({ x: r.current, y: r.voltage })),
        }))}
        live={{ x: Math.min(live.current, MEASURE_X.max), y: live.voltage }}
      />
      <ul className="space-y-3">
        <Goal done={first}>
          With {FIRST_COIL} cm of coil, record {FIRST_SET} voltages, including 12 V. ({count(FIRST_COIL, FIRST_SET)} of{' '}
          {FIRST_SET})
        </Goal>
        {first && (
          <Goal done={second}>
            Slide the contact to {SECOND_COIL} cm. Record {SECOND_SET} voltages, including 12 V. (
            {count(SECOND_COIL, SECOND_SET)} of {SECOND_SET})
          </Goal>
        )}
      </ul>
      <Note>
        {second ? (
          <LongerResult reading={fullBattery(SECOND_COIL)!} guess={prediction.longer} locked={prediction.locked} />
        ) : (
          fullBattery(FIRST_COIL) && (
            <p>
              {prediction.locked && <>You predicted {formatCurrent(prediction.current)} A at 12 V. </>}
              It reads 1.20 A: twice the voltage of 6 V, and twice the current.
            </p>
          )
        )}
      </Note>
    </>
  )
}

const SAID = { double: 'double', same: 'stay the same', half: 'halve' }

function LongerResult({ reading, guess, locked }: { reading: Reading; guess: keyof typeof SAID | null; locked: boolean }) {
  return (
    <p>
      {locked && guess && <>You predicted the current would {SAID[guess]}. </>}
      With twice the coil it halves, to {formatCurrent(reading.current)} A. Both sets fall on straight lines, but at
      different slopes.
    </p>
  )
}
