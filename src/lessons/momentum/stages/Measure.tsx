import { CrashTable } from '../../../components/track/CrashTable'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { formatQuantity } from '../../../utils/format'
import { HEAD_ON, HEAVY, MEASURE_GOALS, measured, type MomentumState } from '../lesson'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { readings, phase } = state
  const done = measured(state)
  const moving = phase === 'moving'
  return (
    <>
      <p>Every crash you launch goes into the log. Cart 1 always starts at 3 m/s.</p>
      <ul className="space-y-3">
        <Goal done={done[0]!}>Run your first prediction: 1 kg into a parked 2 kg, with putty.</Goal>
        <Goal done={done[1]!}>Run your second: two 1 kg carts head on, at 3 m/s each, with putty.</Goal>
        <Goal done={done[2]!}>Run one that bounces, with two different masses.</Goal>
      </ul>
      <div className="flex flex-wrap gap-2">
        {!done[0] && (
          <Button variant="quiet" disabled={moving} onClick={() => dispatch({ type: 'load', crash: HEAVY })}>
            Set up the first
          </Button>
        )}
        {done[0] && !done[1] && (
          <Button variant="quiet" disabled={moving} onClick={() => dispatch({ type: 'load', crash: HEAD_ON })}>
            Set up the second
          </Button>
        )}
      </div>
      <Note>{phase === 'done' && <Verdict state={state} />}</Note>
      {readings.length > 0 && <CrashTable crashes={readings} />}
    </>
  )
}

const SAID = { stop: 'stop dead', right: 'roll on together', apart: 'bounce apart' }

function Verdict({ state: { crash, prediction } }: { state: MomentumState }) {
  const { pair, headOn, saved } = prediction
  if (MEASURE_GOALS[0]!(crash))
    return (
      <p>
        {saved && <>You predicted {formatQuantity(pair)} m/s. </>}The pair rolls at <strong>1 m/s</strong>. Three times the mass is moving, at a third of the speed.
      </p>
    )
  if (MEASURE_GOALS[1]!(crash))
    return (
      <p>
        {saved && headOn && <>You predicted they would {SAID[headOn]}. </>}They <strong>stop dead</strong>. Equal masses at equal and opposite speeds leave
        nothing over.
      </p>
    )
  return <p>Logged. Compare it with the other rows.</p>
}
