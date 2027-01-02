import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { canContinue, LOADS_TO_TRY } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state }: StageProps) {
  const { loads, highest } = state.explored
  const tried = loads.length >= LOADS_TO_TRY
  return (
    <>
      <p>
        Slide a load, or open a switch to unplug it. Both boxes always get the same load, so any difference between them
        will show on the meters.
      </p>
      <ul className="space-y-3">
        <Goal done={tried}>
          Try {LOADS_TO_TRY} other loads and look for a difference. ({Math.min(LOADS_TO_TRY, loads.length)} of {LOADS_TO_TRY})
        </Goal>
        <Goal done={highest}>Find the highest voltage the boxes can show.</Goal>
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>
            Not one difference. But there is a pattern: the more current a box gives, the less voltage is left at its
            terminals.
          </p>
        ) : highest ? (
          <p>12 V with nothing connected, and no load can beat that. Odd, when box A’s battery is 18 V.</p>
        ) : (
          tried && <p>Less current leaves more voltage. What if no current flows at all?</p>
        )}
      </Note>
    </>
  )
}
