import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'short', label: 'The short coil' },
  { value: 'long', label: 'The long coil' },
  { value: 'same', label: 'Both the same' },
]

const REPLY: Record<Hunch, string> = {
  short: 'You called it. But why does the short one win?',
  long: 'You expected the long coil. It has almost seven times more wire, yet it stays dark.',
  same: 'You expected them to match. They share a battery, yet only one lights up.',
}

export function Wonder({ state, dispatch }: StageProps) {
  const { hunch, bench } = state
  return (
    <>
      <p>
        Both coils are wound from the same wire and joined to the same 12 V battery. One is 3 cm long. The other is
        20 cm.
      </p>
      <Choices
        legend="Which one will glow?"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={bench.closed}
      />
      <Note>
        {bench.closed && hunch ? (
          <>
            <p className="font-semibold">Only the short coil glows.</p>
            <p className="mt-1">{REPLY[hunch]}</p>
          </>
        ) : (
          hunch && <p>Now close the switch on the bench and find out.</p>
        )}
      </Note>
    </>
  )
}
