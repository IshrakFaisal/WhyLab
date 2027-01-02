import { type ReactNode } from 'react'
import { roadName } from '../../../components/roads/TownMap'
import { Blank } from '../../../components/ui/Blank'
import { Button } from '../../../components/ui/Button'
import { Kind, Note } from '../../../components/ui/Note'
import type { Failure } from '../../../simulations/dijkstra/rules'
import { testMaps } from '../../../simulations/dijkstra/maps'
import type { StageProps } from './StageProps'

const MAPS = testMaps().length

export const PICKS = [
  { value: 'fewest-roads', label: 'the fewest roads from A' },
  { value: 'cheapest-road', label: 'the cheapest road leading in' },
  { value: 'lowest-tag', label: 'the lowest tag' },
] as const
const OFFERS = [
  { value: 'first', label: 'keeps its first price' },
  { value: 'lower', label: 'drops to the lower price' },
] as const

export function Discover({ state, dispatch }: StageProps) {
  const { rule, verdict, found } = state
  if (found) return <Found />
  return (
    <>
      <p>Turn what you noticed into a rule. Each town may be locked only once, and every locked price has to be right.</p>
      <div className="space-y-3 rounded-lg border border-line bg-white p-4 text-lg leading-loose font-medium">
        <p>
          Always lock the waiting town with{' '}
          <Blank name="Which town to lock" value={rule.pick} options={PICKS} onChange={(pick) => dispatch({ type: 'rule', changes: { pick } })} />
        </p>
        <p>
          When a waiting town is offered less, its tag{' '}
          <Blank name="What a lower offer does" value={rule.offers} options={OFFERS} onChange={(offers) => dispatch({ type: 'rule', changes: { offers } })} />
        </p>
      </div>
      <Button disabled={!rule.pick || !rule.offers || verdict !== null} onClick={() => dispatch({ type: 'testRule' })}>
        Test it on {MAPS} maps
      </Button>
      <Note>{verdict?.failure && <Counterexample failure={verdict.failure} />}</Note>
    </>
  )
}

function Counterexample({ failure: { map, town, claimed, truth, passed } }: { failure: Failure }): ReactNode {
  return (
    <>
      <p className="font-semibold">
        {passed ? `It worked on ${passed} ${passed === 1 ? 'map' : 'maps'}, then failed on this one.` : 'It fails on this map.'}
      </p>
      <p className="mt-1">
        Your rule locks {town} at <strong>{claimed}</strong>. The lit route gets there for <strong>{truth}</strong>, which is {claimed - truth} less. The map on the
        bench has {map.roads.length} roads: {map.roads.map((road) => `${roadName(road)} at ${road.toll}`).join(', ')}.
      </p>
    </>
  )
}

function Found() {
  return (
    <div className="animate-enter space-y-4 motion-reduce:animate-none">
      <p className="text-lg font-semibold">Your rule gets all {MAPS} maps right.</p>
      <div className="plate space-y-1 text-center text-xl font-bold">
        <p>Lock the lowest tag.</p>
        <p>
          Offer each neighbour <span className="text-volt-ink">tag + toll</span>.
        </p>
        <p>Repeat.</p>
      </div>
      <p>
        This is <strong>Dijkstra's algorithm</strong>. Edsger Dijkstra thought of it in 1956, in about twenty minutes, without
        pencil or paper.
      </p>
      <p>
        <Kind>Agreement, not yet a proof.</Kind> Every test compared your prices with a slower method that checks every road
        again and again. {MAPS} maps is a lot, but not all maps. Next, see why it can’t fail.
      </p>
    </div>
  )
}
