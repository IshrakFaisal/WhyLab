import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'dims', label: 'It dims' },
  { value: 'same', label: 'Nothing changes' },
  { value: 'brighter', label: 'It glows brighter' },
]

const REPLY: Record<Hunch, string> = {
  dims: 'You expected the two coils to share. They don’t have to.',
  same: 'You called it.',
  brighter: 'You expected a boost. The first coil doesn’t notice its neighbour at all.',
}

export function Wonder({ state, dispatch }: StageProps) {
  const { hunch, bench } = state
  return (
    <>
      <p>One coil glows on a 12 V battery. Below it waits an identical coil, ready to be connected beside it.</p>
      <Choices
        legend="What will happen to the first coil?"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={bench.joined}
      />
      <Note>
        {bench.joined && hunch ? (
          <>
            <p className="font-semibold">The first coil stays at 3.00 A.</p>
            <p className="mt-1">
              {REPLY[hunch]} Now look at the main meter. It doubled, from 3.00 A to 6.00 A.
            </p>
          </>
        ) : (
          hunch && <p>Now close the branch 2 switch on the bench and watch the meters.</p>
        )}
      </Note>
      {bench.joined && (
        <p className="text-sm text-muted">This battery is ideal. A real one would sag a little as it supplied more current.</p>
      )}
    </>
  )
}
