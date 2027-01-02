import { Bars } from '../../../components/graphs/Bars'
import { LoopTable } from '../../../components/loop/LoopTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { readLoop } from '../../../simulations/kvl/loop'
import { formatQuantity } from '../../../utils/format'
import { canContinue, type KvlState, predictedMeasured, READINGS_NEEDED, triedOtherBattery } from '../lesson'
import { formatVolts, hasReading, takeReading } from '../readings'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { bench, readings } = state
  const live = readLoop(bench)
  const recorded = live.current > 0 && hasReading(readings, takeReading(bench))
  const first = predictedMeasured(state)
  const more = READINGS_NEEDED - 1
  return (
    <>
      <p>{first ? 'Change the coils and the battery, and record each circuit.' : 'Close the switch, then record the four voltages.'}</p>
      <Button
        className="max-lg:sticky max-lg:bottom-3 max-lg:z-1"
        onClick={() => dispatch({ type: 'record' })}
        disabled={live.current === 0 || recorded}
      >
        {recorded ? 'Recorded' : 'Record the voltages'}
      </Button>
      <Bars
        unit="V"
        max={12}
        format={formatVolts}
        rows={[{ label: 'Battery', parts: [live.supply] }, ...live.drops.map((volts, i) => ({ label: `Coil ${i + 1}`, parts: [volts] }))]}
      />
      <ul className="space-y-3">
        <Goal done={first}>Record the circuit you predicted: 1, 2 and 3 Ω.</Goal>
        {first && (
          <>
            <Goal done={readings.length > more}>
              Record {more} more circuits. ({Math.min(more, readings.length - 1)} of {more})
            </Goal>
            <Goal done={triedOtherBattery(state)}>Use a different battery voltage at least once.</Goal>
          </>
        )}
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>Every circuit shared its voltage differently. Something about the whole trip stayed the same. Time to find it.</p>
        ) : (
          first && <Compared prediction={state.prediction} />
        )}
      </Note>
      {readings.length > 0 && <LoopTable readings={readings} />}
    </>
  )
}

function Compared({ prediction: { volts, locked } }: { prediction: KvlState['prediction'] }) {
  const equal = volts[0] === volts[1] && volts[1] === volts[2]
  return (
    <p>
      {locked && <>You predicted {volts.map(formatQuantity).join(', ')} V. </>}
      They read 2, 4 and 6 V.{' '}
      {locked && equal
        ? 'The coils don’t share equally. The same current flows through all three, so more resistance takes more voltage.'
        : 'The same current flows through all three, so more resistance takes more voltage.'}
    </p>
  )
}
