import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { MAIN_MAP } from '../../../simulations/dijkstra/maps'
import { costOf } from '../../../engine/graph-algorithms/graph'
import { BEST, FEWEST_COST, ROUTES } from '../lesson'
import type { StageProps } from './StageProps'

export function Explore({ state: { route, best }, dispatch }: StageProps) {
  const cost = costOf(MAIN_MAP, route)!
  const arrived = route.at(-1) === MAIN_MAP.goal
  return (
    <>
      <p>Drive the van yourself. Tap a glowing town to go there, and tap the town behind you to turn back.</p>
      <p className="text-lg">
        {route.join(' → ')}: <strong className="font-mono text-volt-ink">{cost}</strong> so far
      </p>
      <Button variant="quiet" disabled={route.length === 1} onClick={() => dispatch({ type: 'goHome' })}>
        Back to A
      </Button>
      <ul className="space-y-3">
        <Goal done={best !== null && best < FEWEST_COST}>Reach G for less than {FEWEST_COST}.</Goal>
        <Goal done={best === BEST}>Reach G for {BEST}.</Goal>
      </ul>
      <Note>
        {best === BEST ? (
          <p>
            You found it, and {BEST} is the cheapest. But you only know that because you were told. To be sure on your own,
            you would have to check all {ROUTES} routes, or find a better argument.
          </p>
        ) : (
          arrived && <p>You paid {cost}. {best !== null && best < cost ? `Your cheapest so far is ${best}.` : 'Is there a cheaper way?'}</p>
        )}
      </Note>
    </>
  )
}
