import { Bars } from '../../../components/graphs/Bars'
import { ForkTable } from '../../../components/junction/ForkTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { readJunction } from '../../../simulations/kcl/junction'
import { formatCurrent } from '../../../utils/format'
import { canContinue, type KclState, predictedMeasured, READINGS_NEEDED } from '../lesson'
import { hasReading, takeReading } from '../readings'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { bench, readings } = state
  const live = readJunction(bench)
  const recorded = live.main > 0 && hasReading(readings, takeReading(bench))
  const first = predictedMeasured(state) !== undefined
  const more = READINGS_NEEDED - 1

  return (
    <>
      <p>{first ? 'Change the coils and record what the four meters say.' : 'Close the main switch, then record what the four meters say.'}</p>
      <Button
        className="max-lg:sticky max-lg:bottom-3 max-lg:z-1"
        onClick={() => dispatch({ type: 'record' })}
        disabled={live.main === 0 || recorded}
      >
        {recorded ? 'Recorded' : 'Record all four meters'}
      </Button>
      <Bars
        unit="A"
        format={formatCurrent}
        max={8}
        rows={[
          { label: 'Main', parts: [live.main] },
          { label: 'Branch 1', parts: [live.first] },
          { label: 'Branch 2', parts: [live.second] },
          { label: 'Return', parts: [live.returning] },
        ]}
      />
      <ul className="space-y-3">
        <Goal done={first}>Record the circuit you predicted: 10 Ω and 20 Ω.</Goal>
        {first && (
          <Goal done={canContinue(state)}>
            Record {more} more with different coils. ({Math.min(more, readings.length - 1)} of {more})
          </Goal>
        )}
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>Four readings, and no two alike. One thing about them never changes. Time to find it.</p>
        ) : (
          first && <Compared prediction={state.prediction} />
        )}
      </Note>
      {readings.length > 0 && <ForkTable readings={readings} last={{ heading: 'Return', value: (r) => formatCurrent(r.returning) }} />}
    </>
  )
}

const AFTERWARDS = { less: 'less', same: 'the same', more: 'more' }

function Compared({ prediction: { first, second, afterwards, locked } }: { prediction: KclState['prediction'] }) {
  return (
    <div className="space-y-2">
      <p>
        {locked && (
          <>
            You predicted {formatCurrent(first)} A and {formatCurrent(second)} A.{' '}
          </>
        )}
        They read 1.20 A and 0.60 A. Half the resistance, twice the current.
      </p>
      <p>
        {locked && afterwards && <>You expected {AFTERWARDS[afterwards]} on the way back. </>}
        The return meter matches the main one. Coils use energy, not charge.
      </p>
    </div>
  )
}
