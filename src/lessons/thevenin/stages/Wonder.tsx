import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'a', label: 'Box A' },
  { value: 'b', label: 'Box B' },
  { value: 'same', label: 'Neither' },
]

const REPLY: Record<Hunch, string> = {
  a: 'The bigger battery gave it no advantage.',
  b: 'Fewer coils in the way gave it no advantage.',
  same: 'You called it.',
}

export function Wonder({ state, dispatch }: StageProps) {
  const { hunch, compared } = state
  return (
    <>
      <p>
        Box A hides an 18 V battery and two coils. Box B has a weaker battery and only one coil. You are about to connect
        the same 8 Ω coil, called the <strong>load</strong>, to each.
      </p>
      <Choices
        legend="Which box will push more current through its load?"
        layout="grid grid-cols-3 gap-2"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={compared}
      />
      {hunch && !compared && <Button onClick={() => dispatch({ type: 'compare' })}>Connect both loads</Button>}
      <Note>
        {compared && hunch && (
          <>
            <p className="font-semibold">8 V and 1 A, from both.</p>
            <p className="mt-1">
              {REPLY[hunch]} Is that a coincidence with this one load, or is there no way to tell these boxes apart from
              outside?
            </p>
          </>
        )}
      </Note>
    </>
  )
}
