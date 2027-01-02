import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { canContinue, RAISE } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state }: StageProps) {
  const { doubled, raised } = state.explored
  return (
    <>
      <p>Drag each brass contact to change how much of its coil carries current. Every centimetre is 1 Ω.</p>
      <ul className="space-y-3">
        <Goal done={doubled}>Make one branch carry twice the current of the other.</Goal>
        <Goal done={raised}>Raise the main current by {RAISE} A, moving only branch 2.</Goal>
      </ul>
      <Note>
        {canContinue(state) ? (
          <p>
            Each coil takes its own current from the same 12 V. Less resistance takes more. So the split is equal only
            when the coils match, and the main wire has to keep up with both.
          </p>
        ) : raised ? (
          <p>Branch 1 never moved, yet the main current rose. Which meters changed together?</p>
        ) : (
          doubled && <p>So charge does not simply split in half at a fork. Compare the two resistances.</p>
        )}
      </Note>
      <p className="text-sm text-muted">
        The dots are electrons, which leave the battery's negative end. Conventional current points the other way round
        the loop. What you find here is true for both.
      </p>
    </>
  )
}
