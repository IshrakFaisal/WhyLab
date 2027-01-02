import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { canContinue, LOADS_TO_TRY } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state }: StageProps) {
  const { loads, halved } = state.explored
  const tried = loads.length >= LOADS_TO_TRY
  return (
    <>
      <p>
        The lid is back on, so judge the box by its meters alone. The contact sits at the very start of the coil, which
        leaves plain wire. Slide it along to put a load in the way.
      </p>
      <ul className="space-y-3">
        <Goal done={tried}>
          Try {LOADS_TO_TRY} different loads. ({Math.min(LOADS_TO_TRY, loads.length)} of {LOADS_TO_TRY})
        </Goal>
        <Goal done={halved}>Find the load that gets half of the 3 A.</Goal>
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>The more voltage a load needs, the less of the 3 A reaches it. At 4 Ω, exactly half goes missing. Where does it go?</p>
        ) : halved ? (
          <p>1.5 A at 4 Ω: exactly half. Keep that number in mind.</p>
        ) : (
          tried && <p>Every ohm you add lets less current through. Look for 1.50 A.</p>
        )}
      </Note>
    </>
  )
}
