import { type Piece, PIECES, ROUND, type Trouble, troubleWith } from '../../lessons/dijkstra/method'
import { roadName } from '../roads/TownMap'
import { WriteSteps } from './WriteSteps'

const ORDER = (['lock', 'total', 'nearest', 'toll', 'lowest'] as const satisfies readonly Piece[]).map((id) => ({ id, says: PIECES[id] }))

/** Dijkstra's method, rebuilt from its steps and carried out on test maps. */
export const WriteMethod = ({ onDone }: { onDone: () => void }) => (
  <WriteSteps
    intro="A starts with tag 0. Build the round that repeats from there."
    pieces={ORDER}
    round={ROUND}
    until="Repeat until every town is locked."
    explain={(steps: readonly Piece[]) => {
      const trouble = troubleWith(steps)
      return trouble && <Explained trouble={trouble} />
    }}
    passed="It gets every test map right."
    onDone={onDone}
  />
)

function Explained({ trouble }: { trouble: Trouble }) {
  if (trouble.kind === 'no-town') return <>Step 1 has no town to work with. Each round has to pick one first.</>
  if (trouble.kind === 'never-locks') return <>No town is ever locked, so the rounds never end.</>
  const { map, town, claimed, truth } = trouble
  return (
    <>
      Take three roads: {map.roads.map((road) => `${roadName(road)} costs ${road.toll}`).join(', ')}.{' '}
      {claimed === null ? `Town ${town} never gets a tag.` : `This gives ${town} the tag ${claimed}. The real cheapest price is ${truth}.`}
    </>
  )
}
