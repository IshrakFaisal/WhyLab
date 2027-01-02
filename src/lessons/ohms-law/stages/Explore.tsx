import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { canContinue } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state }: StageProps) {
  const { glowed, darkened } = state.explored
  return (
    <>
      <p>
        Tap the battery to add or remove cells. Drag the brass contact to choose how much of the coil carries current.
      </p>
      <ul className="space-y-3">
        <Goal done={glowed}>Make the coil glow.</Goal>
        <Goal done={darkened}>Make it go dark again without removing a cell or opening the switch.</Goal>
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>
            Same battery, longer coil, slower electrons. So two things set the current: how hard the battery pushes,
            and how much coil it has to push through.
          </p>
        ) : (
          glowed && <p>Look at the electrons inside the wire. Faster drift means more current, and more heat.</p>
        )}
      </Note>
      <p className="text-sm text-muted">
        Electrons leave the battery's negative end. By convention, current is said to flow the opposite way.
      </p>
    </>
  )
}
