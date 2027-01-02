import { BoxPlot } from '../../../components/boxes/BoxPlot'
import { BoxTable } from '../../../components/boxes/BoxTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { formatQuantity } from '../../../utils/format'
import { canContinue, measuredOpen, predictedMeasured, READINGS_NEEDED, type TheveninState } from '../lesson'
import { connected, hasReading, takeReading } from '../readings'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { bench, readings } = state
  const load = connected(bench)
  const { voltage, current } = takeReading(load)
  const recorded = hasReading(readings, load)
  const first = predictedMeasured(state)
  const waiting = !first && load === null
  return (
    <>
      <p>{first ? 'Both boxes agree every time, so one reading covers both. Change the load and record a few more.' : 'Close a switch, then record what the boxes give.'}</p>
      <Button className="max-lg:sticky max-lg:bottom-3 max-lg:z-1" onClick={() => dispatch({ type: 'record' })} disabled={waiting || recorded}>
        {recorded ? 'Recorded' : 'Record the reading'}
      </Button>
      <BoxPlot
        readings={readings}
        live={waiting ? null : { x: current, y: voltage }}
        summary={`Voltage against current, with ${readings.length} ${readings.length === 1 ? 'reading' : 'readings'} recorded.`}
      />
      <ul className="space-y-3">
        <Goal done={first}>Record the load you predicted: 4 Ω.</Goal>
        {first && (
          <>
            <Goal done={measuredOpen(state)}>Record the voltage with nothing connected.</Goal>
            <Goal done={readings.length >= READINGS_NEEDED}>
              Record {READINGS_NEEDED} readings in all. ({Math.min(READINGS_NEEDED, readings.length)} of {READINGS_NEEDED})
            </Goal>
          </>
        )}
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>Every reading falls on one straight line. Whatever is inside, that line is all the outside world ever sees.</p>
        ) : (
          first && <Compared prediction={state.prediction} />
        )}
      </Note>
      {readings.length > 0 && <BoxTable readings={readings} />}
    </>
  )
}

function Compared({ prediction: { volts, locked } }: { prediction: TheveninState['prediction'] }) {
  const why =
    volts === 6
      ? 'Exactly right.'
      : volts >= 8
        ? 'More current flows now, and it costs voltage inside the box.'
        : 'Halving the load doesn’t halve the voltage, because the current rises too.'
  return (
    <p>
      {locked && <>You predicted {formatQuantity(volts)} V. </>}Both boxes read 6 V. {locked && why}
    </p>
  )
}
