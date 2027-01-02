import { type Piece, PIECES, ROUND, type Trouble, troubleWith } from '../../lessons/greedy/method'
import { WriteSteps } from './WriteSteps'

const ORDER = (['rest', 'smallest', 'pay', 'full', 'largest'] as const satisfies readonly Piece[]).map((id) => ({ id, says: PIECES[id] }))

/** The greedy method for coins, rebuilt from its steps and carried out on test amounts. */
export const WriteChange = ({ onDone }: { onDone: () => void }) => (
  <WriteSteps
    intro="The coins are 1, 3 and 6, so each divides the next. Build the round that repeats."
    pieces={ORDER}
    round={ROUND}
    until="Repeat until nothing is left to pay."
    explain={(steps: readonly Piece[]) => {
      const trouble = troubleWith(steps)
      return trouble && <Explained trouble={trouble} />
    }}
    passed="It pays every test amount with the fewest coins."
    onDone={onDone}
  />
)

function Explained({ trouble }: { trouble: Trouble }) {
  if (trouble.kind === 'no-coin') return <>Step 1 has no coin to work with. Each round has to pick one first.</>
  if (trouble.kind === 'never-pays') return <>No coin ever leaves the machine.</>
  const { amount, paid } = trouble
  if (trouble.kind === 'never-ends') return <>To pay {amount}, this pays {paid.join(' + ')} and goes on for ever. It loses track of what is left.</>
  return (
    <>
      To pay {amount}, this pays {paid.join(' + ')}. That is {paid.length} coins, where {trouble.best.length} would do.
    </>
  )
}
