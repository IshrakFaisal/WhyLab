import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { FEWEST, FEWEST_COST, GREEDY, GREEDY_COST, type Hunch, ROUTES } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'fewest', label: 'Take the route with the fewest roads' },
  { value: 'cheapest-next', label: 'At each town, take the cheapest road on' },
  { value: 'all', label: 'Check every route' },
]

export function Wonder({ state: { hunch }, dispatch }: StageProps) {
  return (
    <>
      <p>
        A van has to get from A to the flag at G. Every road charges the toll on its sign. {ROUTES} routes lead there, and
        the driver wants the cheapest.
      </p>
      <Choices
        legend="How would you choose?"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={hunch !== null}
      />
      <Note>
        {hunch === 'all' ? (
          <p>
            That works for {ROUTES} routes. But each new town can multiply them, and a real country has more routes than any
            computer could check. Map apps answer in a moment, so there must be a better way.
          </p>
        ) : (
          hunch && (
            <p>
              The van follows your rule: {(hunch === 'fewest' ? FEWEST : GREEDY).join(' → ')}. It pays{' '}
              <strong>{hunch === 'fewest' ? FEWEST_COST : GREEDY_COST}</strong>. That is not the cheapest. Can you beat it?
            </p>
          )
        )}
      </Note>
    </>
  )
}
