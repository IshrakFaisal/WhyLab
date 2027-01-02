import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { canContinue } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state }: StageProps) {
  const { moved, half } = state.explored
  return (
    <>
      <p>Work the switch, slide the contacts, and add or remove cells. Keep an eye on the height drawing.</p>
      <ul className="space-y-3">
        <Goal done={moved}>Move the 12 V off the switch.</Goal>
        <Goal done={half}>Give one coil exactly half of the battery’s voltage.</Goal>
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>
            One coil gets half when it has as much resistance as the other two together. Lengthen any coil, and it takes
            voltage from its neighbours.
          </p>
        ) : moved ? (
          <p>Current flows, the cliff is gone, and the coils make the descent instead.</p>
        ) : (
          half && <p>Now close the switch.</p>
        )}
      </Note>
      <p className="text-sm text-muted">
        The white marker walks round the loop from the battery’s negative end. It isn’t an electron. It only shows the
        voltage at each place.
      </p>
    </>
  )
}
