import type { ReactNode } from 'react'
import { Ending } from '../../../components/ending/Ending'
import { Offers } from '../../../components/roads/Offers'
import { RouteCost } from '../../../components/roads/RouteCost'
import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { dijkstra, lowest, routeTo } from '../../../engine/graph-algorithms/locking'
import { MAIN_MAP, START } from '../../../simulations/dijkstra/maps'
import { type Challenge, CHALLENGES, MAX_TOLL } from '../challenges'
import { type DijkstraState, MAIN_STEPS, ROUTES } from '../lesson'
import type { StageProps } from './StageProps'

export function Apply({ state, dispatch }: StageProps) {
  if (state.finished) return <Finished state={state} dispatch={dispatch} />
  const { index, seed, current: job, answer, result } = state.challenge
  const solved = result === 'solved'
  return (
    <>
      <div key={`${index}-${seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief job={job} />
      </div>
      {job.kind !== 'run' && (
        <>
          <ValueSlider
            label={job.kind === 'tag' ? `${job.town}’s new tag` : `Toll on ${job.road.from}–${job.road.to}`}
            unit=""
            unitName="coins"
            min={0}
            max={MAX_TOLL}
            step={1}
            value={answer}
            onChange={(value) => dispatch({ type: 'answer', value })}
            disabled={solved}
          />
          {!solved && (
            <Button disabled={answer === 0} onClick={() => dispatch({ type: 'check' })}>
              {job.kind === 'tag' ? 'Check my answer' : 'Send the van'}
            </Button>
          )}
        </>
      )}
      <Note>
        <Feedback challenge={state.challenge} />
      </Note>
      <div className="flex flex-wrap gap-2">
        {solved && <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new map
        </Button>
      </div>
    </>
  )
}

function Brief({ job }: { job: Challenge }) {
  let title: string
  let text: ReactNode
  switch (job.kind) {
    case 'tag':
      title = 'Update a price'
      text = (
        <>
          The run has stopped halfway. {job.next} has the lowest tag, so it is locked next. What will <strong>{job.town}</strong>’s tag say after that?
        </>
      )
      break
    case 'run':
      title = 'Plan a delivery'
      text = 'A new map. Lock the towns in the right order until G is locked. Then its tag is the cheapest price, and you can stop.'
      break
    case 'toll':
      title = 'Set the toll'
      text = (
        <>
          You own the road <strong>{job.road.from}–{job.road.to}</strong>. The van always takes the cheapest route from A to G. What is the most you
          can charge without another route being cheaper?
        </>
      )
  }
  return (
    <>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p>{text}</p>
    </>
  )
}

function Feedback({ challenge: { current: job, run, answer, result, picked } }: { challenge: DijkstraState['challenge'] }): ReactNode {
  if (job.kind === 'run') {
    if (result === 'wrong-town') {
      const better = lowest(run)[0]!
      return (
        <p>
          <strong>Not {picked} yet.</strong> Its tag is {run.tags[picked!]!.cost}, but {better} has {run.tags[better]!.cost}. A road through {better} could still
          bring {picked} down.
        </p>
      )
    }
    if (result === 'solved')
      return (
        <p>
          <strong>Delivered.</strong> {routeTo(run, job.map.goal).join(' → ')} costs {run.tags[job.map.goal]!.cost}. Follow each tag back to where it came from
          to read the route.
        </p>
      )
    return run.last && <Offers run={run} />
  }
  if (!result) return null
  if (job.kind === 'tag') {
    const from = job.run.tags[job.next]!.cost
    const before = job.run.tags[job.town]!.cost
    return result === 'solved' ? (
      <p>
        <strong>Right.</strong> {job.next} offers {from} + {job.answer - from} = {job.answer}, which beats {before}.
      </p>
    ) : (
      <p>
        <strong>Too {result === 'too-high' ? 'high' : 'low'}.</strong> Add the toll from {job.next} to {job.next}’s own tag, and keep the lower of that and {before}.
      </p>
    )
  }
  if (result === 'solved')
    return (
      <p>
        <strong>As much as it can carry.</strong> At {answer}, your route costs {job.rival}, the same as the best route without your road. One more and the van
        goes elsewhere.
      </p>
    )
  return result === 'too-high' ? (
    <p>
      <strong>The van went another way.</strong> It found a route for {job.rival}. Your road made its route dearer than that.
    </p>
  ) : (
    <p>
      <strong>The van came, but you could charge more.</strong> Its route costs {job.rival - job.answer + answer}. Without your road, the best is {job.rival}.
    </p>
  )
}

function Finished({ state, dispatch }: StageProps) {
  const { map } = state.play
  return (
    <Ending
      concept="dijkstra"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<RouteCost map={map} route={routeTo(dijkstra(map, START).at(-1)!, map.goal)} />}
    >
      <p>So can you be sure of the cheapest route without checking all {ROUTES}? You can now.</p>
      <dl className="space-y-3">
        {[
          { name: 'Checking every route', figure: `${ROUTES} routes` },
          { name: 'Locking the lowest tag', figure: `${MAIN_MAP.towns.length} towns, once each` },
        ].map(({ name, figure }) => (
          <div key={name} className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
            <dt>{name}</dt>
            <dd className="text-lg font-bold">{figure}</dd>
          </div>
        ))}
      </dl>
      <div className="plate">
        <RouteCost map={MAIN_MAP} route={routeTo(MAIN_STEPS.at(-1)!, MAIN_MAP.goal)} />
      </div>
      <p>
        When G had the lowest tag, every other way in already cost more. That is the proof, and it needed no list of routes. Map apps build on this same idea,
        with extra tricks for speed.
        {state.hunch === 'all' ? ' You wanted to check every route. Now you know why you don’t have to.' : ''}
      </p>
    </Ending>
  )
}
