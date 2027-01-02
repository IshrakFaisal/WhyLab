import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'same', label: '1 A' },
  { value: 'more', label: '3 A' },
  { value: 'endless', label: 'No limit' },
]

const REPLY: Record<Hunch, string> = {
  same: '1 A was flowing before the wire joined in, but the wire changed the circuit.',
  more: 'You called it.',
  endless: 'A wire straight across an ideal battery would have no limit. Here the 6 Ω coil stands in the way.',
}

export function Wonder({ state, dispatch }: StageProps) {
  const { hunch, joined } = state
  return (
    <>
      <p>
        Nothing is plugged into this box, yet 1 A goes round inside it. The switch outside leads to plain wire. Close it,
        and the wire joins the two terminals directly.
      </p>
      <Choices
        legend="How much current will the wire carry?"
        layout="grid grid-cols-3 gap-2"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={joined}
      />
      {hunch && !joined && <Button onClick={() => dispatch({ type: 'join' })}>Join the terminals</Button>}
      <Note>
        {joined && hunch && (
          <>
            <p className="font-semibold">3 A, and the 12 Ω coil has gone quiet.</p>
            <p className="mt-1">{REPLY[hunch]} So what does this box do with its 3 A when a real load takes the wire’s place?</p>
          </>
        )}
      </Note>
      <p className="text-sm text-muted">This is a short circuit. It’s safe on this virtual bench, but never try it with a real battery or a wall socket.</p>
    </>
  )
}
