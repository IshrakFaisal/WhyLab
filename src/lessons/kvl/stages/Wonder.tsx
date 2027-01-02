import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'none', label: '0 V' },
  { value: 'share', label: '4 V' },
  { value: 'all', label: '12 V' },
]

const REPLY: Record<Hunch, string> = {
  none: 'No current doesn’t mean no voltage.',
  share: 'The gap doesn’t take a share. It takes everything.',
  all: 'You called it.',
}

export function Wonder({ state, dispatch }: StageProps) {
  const { hunch, probed } = state
  return (
    <>
      <p>
        The switch is open, so nothing flows. A voltmeter reads 0 V across every coil, yet the battery still reads 12 V.
      </p>
      <Choices
        legend="What will a voltmeter read across the open gap?"
        layout="grid grid-cols-3 gap-2"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={probed}
      />
      {hunch && !probed && <Button onClick={() => dispatch({ type: 'probe' })}>Touch the probes to the gap</Button>}
      <Note>
        {probed && hunch && (
          <>
            <p className="font-semibold">All 12 V are across the gap.</p>
            <p className="mt-1">
              {REPLY[hunch]} The drawing below the circuit shows the voltage as height. It stays level along the whole
              loop, then falls off a cliff at the switch.
            </p>
          </>
        )}
      </Note>
    </>
  )
}
