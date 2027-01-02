import { RoundTable } from '../../../components/curve/RoundTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { guessOf } from '../../../simulations/newton-raphson/bench'
import { formatReading } from '../../../utils/format'
import { FIRST_LINE, measured, type NewtonState, STEEP_LINE } from '../lesson'
import type { StageProps } from './StageProps'

const SHOWN = 7

export function Measure({ state, dispatch }: StageProps) {
  const { readings, bench } = state
  const done = measured(state)
  return (
    <>
      <p>Every line you follow goes into the table. Change the start as often as you like.</p>
      <ul className="space-y-3">
        <Goal done={done[0]!}>Follow the line you predicted: from 3, height 6, slope 6.</Goal>
        <Goal done={done[1]!}>Follow one with the same height and a slope of 10.</Goal>
        <Goal done={done[2]!}>Follow one from where the curve is below the rail.</Goal>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="quiet" onClick={() => dispatch({ type: 'load', at: FIRST_LINE })}>
          Curve 1, from 3
        </Button>
        <Button variant="quiet" onClick={() => dispatch({ type: 'load', at: STEEP_LINE })}>
          Curve 2, from 2
        </Button>
      </div>
      <Note>{bench.rounds === 1 && <Verdict state={state} />}</Note>
      {readings.length > 0 && <RoundTable rows={readings.slice(-SHOWN)} />}
    </>
  )
}

const SAID = { nearer: 'nearer', same: 'in the same place', further: 'further away' }

function Verdict({ state: { bench, prediction } }: { state: NewtonState }) {
  const from = ({ spec, start }: typeof FIRST_LINE) => bench.spec.kind === spec.kind && bench.start === start
  const { lands, steeper, saved } = prediction
  if (from(FIRST_LINE))
    return (
      <p>
        {saved && <>You predicted {formatReading(lands)}. </>}It lands at <strong>2</strong>. A line that drops 6 in one step needs one step to drop 6.
      </p>
    )
  if (from(STEEP_LINE))
    return (
      <p>
        {saved && steeper && <>You said {SAID[steeper]}. </>}It lands at <strong>1.4</strong>, only 0.6 away. A steeper line comes down sooner.
      </p>
    )
  return <p>From {formatReading(bench.start)} to {formatReading(guessOf(bench))}. It’s in the table.</p>
}
