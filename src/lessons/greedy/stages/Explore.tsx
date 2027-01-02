import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { largestFirst } from '../../../engine/change/change'
import { PUZZLE, PUZZLE_AMOUNT } from '../../../simulations/greedy/tills'
import { beatAnother, beatSix, sum } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state, dispatch }: StageProps) {
  const { amount, paid } = state
  const machine = largestFirst(PUZZLE, amount).coins.length
  const done = sum(paid) === amount
  return (
    <>
      <p>Tap a coin on the machine to drop it into your tray. Pay the same amount with fewer coins. Use the slider to change the amount.</p>
      <ul className="space-y-3">
        <Goal done={beatSix(state)}>Pay {PUZZLE_AMOUNT} with fewer coins than the machine.</Goal>
        <Goal done={beatAnother(state)}>Beat it on one more amount.</Goal>
      </ul>
      <TrayButtons empty={paid.length === 0} onBack={() => dispatch({ type: 'takeBack' })} onEmpty={() => dispatch({ type: 'empty' })} />
      <Note>
        {done && (
          <p>
            {paid.length < machine ? (
              <>
                <strong>You beat it.</strong> {paid.join(' + ')} is {paid.length} coins. The machine needs {machine}.{' '}
                {beatAnother(state) ? 'So its rule can’t be right for every amount.' : 'Is 6 the only amount where that works?'}
              </>
            ) : paid.length === machine ? (
              <>Level: {machine} {machine === 1 ? 'coin' : 'coins'} each. Take some back, or try another amount.</>
            ) : (
              <>You used {paid.length} coins, and the machine only {machine}.</>
            )}
          </p>
        )}
      </Note>
    </>
  )
}

export const TrayButtons = ({ empty, onBack, onEmpty }: { empty: boolean; onBack: () => void; onEmpty: () => void }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="quiet" disabled={empty} onClick={onBack}>
      Take one back
    </Button>
    <Button variant="quiet" disabled={empty} onClick={onEmpty}>
      Empty the tray
    </Button>
  </div>
)
