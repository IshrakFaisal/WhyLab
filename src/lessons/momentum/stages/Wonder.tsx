import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { OPENING } from '../../../simulations/momentum/crashes'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'same', label: 'Still 2 m/s' },
  { value: 'half', label: '1 m/s' },
  { value: 'quarter', label: '0.5 m/s' },
]

export function Wonder({ state: { hunch, phase, crash }, dispatch }: StageProps) {
  return (
    <>
      <p>
        These carts roll almost without friction. The left one rolls at 2 m/s. An identical one is parked, and there is a lump of putty between them. They crash
        and stick.
      </p>
      <Choices
        legend="How fast does the stuck pair roll on?"
        layout="grid grid-cols-3 gap-2"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={hunch !== null}
      />
      <Note>
        {hunch &&
          phase === 'done' &&
          (crash.e ? (
            <p>
              <strong>Cart 1 stops dead.</strong> Cart 2 leaves at 2 m/s. The same carts, the same start, and a very different end. Yet one thing came out the same in both crashes. What?
            </p>
          ) : (
            <p>
              <strong>1 m/s.</strong> {hunch === 'half' ? 'You called it.' : 'Exactly half the speed.'} Twice as much is moving, half as fast. Now swap the putty for a spring.
            </p>
          ))}
      </Note>
      {hunch && (
        <Button
          variant="quiet"
          disabled={phase === 'moving'}
          onClick={() => {
            dispatch({ type: 'load', crash: { ...OPENING, e: crash.e ? 0 : 1 } })
            dispatch({ type: 'launch' })
          }}
        >
          {crash.e ? 'Crash with putty' : 'Crash with a spring'}
        </Button>
      )}
    </>
  )
}
