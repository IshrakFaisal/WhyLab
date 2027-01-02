import { CurrentPlot } from '../../../components/boxes/BoxPlot'
import { BoxTable } from '../../../components/boxes/BoxTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { formatQuantity } from '../../../utils/format'
import { connected, hasReading, takeReading } from '../../thevenin/readings'
import { canContinue, measuredWire, type NortonState, predictedMeasured, READINGS_NEEDED } from '../lesson'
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
      <p>{first ? 'Change the load and record a few more. Watch how the two readings move together.' : 'Close the switch, then record what the box gives.'}</p>
      <Button className="max-lg:sticky max-lg:bottom-3 max-lg:z-1" onClick={() => dispatch({ type: 'record' })} disabled={waiting || recorded}>
        {recorded ? 'Recorded' : 'Record the reading'}
      </Button>
      <CurrentPlot
        readings={readings}
        live={waiting ? null : { x: voltage, y: current }}
        summary={`Current against voltage, with ${readings.length} ${readings.length === 1 ? 'reading' : 'readings'} recorded.`}
      />
      <ul className="space-y-3">
        <Goal done={first}>Record the load you predicted: 8 Ω.</Goal>
        {first && (
          <>
            <Goal done={measuredWire(state)}>Record plain wire, with the contact at 0 Ω.</Goal>
            <Goal done={readings.length >= READINGS_NEEDED}>
              Record {READINGS_NEEDED} readings in all. ({Math.min(READINGS_NEEDED, readings.length)} of {READINGS_NEEDED})
            </Goal>
          </>
        )}
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>One straight line again. It starts at 3 A, and every 4 V at the terminals costs another 1 A.</p>
        ) : (
          first && <Compared prediction={state.prediction} />
        )}
      </Note>
      {readings.length > 0 && <BoxTable readings={readings} />}
    </>
  )
}

function Compared({ prediction: { amps, locked } }: { prediction: NortonState['prediction'] }) {
  const why =
    amps === 1
      ? 'Exactly right.'
      : amps >= 1.5
        ? 'More resistance in the way always lets less through than the 1.5 A at 4 Ω.'
        : 'Doubling the load doesn’t halve the current, because the voltage rises too.'
  return (
    <p>
      {locked && <>You predicted {formatQuantity(amps)} A. </>}The box gives 1 A. {locked && why}
    </p>
  )
}
