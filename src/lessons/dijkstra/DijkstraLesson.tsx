import { type Dispatch, type ReactNode, useEffect } from 'react'
import { Controls } from '../../components/bench/Controls'
import { LessonShell } from '../../components/lesson/LessonShell'
import { PlayMap } from '../../components/roads/PlayMap'
import { Stepper } from '../../components/roads/Stepper'
import { TownMap } from '../../components/roads/TownMap'
import { ValueSlider } from '../../components/ValueSlider'
import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { costOf } from '../../engine/graph-algorithms/graph'
import { dijkstra, lock, type Run, routeTo, waiting } from '../../engine/graph-algorithms/locking'
import { MAIN_MAP, payingMap, type RoadMap, START, withToll } from '../../simulations/dijkstra/maps'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { canContinue, canDrive, type DijkstraAction, type DijkstraState, FEWEST, GREEDY, LAST_REASON, MAIN_STEPS, PAYING_REASON, STEPS_REASON } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'Twenty-one routes', Page: Wonder, next: 'Drive it yourself' },
  { title: 'Find a cheaper way', Page: Explore, next: 'Make a prediction' },
  { title: 'Which price is safe?', Page: Predict, next: 'Test it on the map' },
  { title: 'Lock the prices', Page: Measure, next: 'Find the rule' },
  { title: 'Write your rule', Page: Discover, next: 'See why it works' },
  { title: 'Why it can’t go wrong', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Look at the other ways in', 'Drive a little further', 'Join the links', 'Break the rule']

interface Props {
  state: DijkstraState
  dispatch: Dispatch<DijkstraAction>
}

export function DijkstraLesson({ state, dispatch }: Props) {
  const { stage, finished, reason } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('dijkstra')
  }, [finished])

  return (
    <LessonShell
      question="How can you be sure of the cheapest route?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'dijkstra', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={<LessonMap state={state} dispatch={dispatch} />}
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

const LABEL = 'Map of towns and toll roads'
const LEGEND = 'A dashed tag may still drop. A solid tag with a padlock is locked.'

export const pricesOf = ({ tags }: Run): Record<string, number> => Object.fromEntries(Object.entries(tags).map(([town, { cost }]) => [town, cost]))

function RunMap({ map = MAIN_MAP, run, ...rest }: { map?: RoadMap; run: Run } & Partial<Parameters<typeof TownMap>[0]>) {
  return <TownMap map={map} label={LABEL} caption={LEGEND} tags={pricesOf(run)} locked={run.locked} last={run.last} {...rest} />
}

function LessonMap({ state, dispatch }: Props): ReactNode {
  const { stage, route, run, verdict, reason, shown, pay, challenge, hunch } = state
  if (state.finished) return state.ending === 'found' ? <PlayMap {...state.play} onRoad={(road) => dispatch({ type: 'playRoad', road })} onToll={(toll) => dispatch({ type: 'playToll', toll })} /> : <RunMap run={MAIN_STEPS.at(-1)!} last={null} route={routeTo(MAIN_STEPS.at(-1)!, MAIN_MAP.goal)} />

  const lockable = (now: Run) => (town: string) => (waiting(now).includes(town) ? `Lock ${town}` : undefined)
  switch (stage) {
    case WONDER:
      return <TownMap map={MAIN_MAP} label={LABEL} route={hunch === 'fewest' ? FEWEST : hunch === 'cheapest-next' ? GREEDY : [START]} />
    case EXPLORE: {
      const paid = Object.fromEntries(route.map((town, i) => [town, costOf(MAIN_MAP, route.slice(0, i + 1))!]))
      return (
        <TownMap
          map={MAIN_MAP}
          label={LABEL}
          route={route}
          tags={paid}
          caption="Each tag shows what the van has paid by then."
          onTown={(town) => dispatch({ type: 'drive', town })}
          townAction={(town) => (canDrive(state, town) ? (route.at(-2) === town ? `Go back to ${town}` : `Drive to ${town}`) : undefined)}
        />
      )
    }
    case PREDICT:
      return <RunMap run={MAIN_STEPS[1]!} last={null} hidden={({ from, to }) => from !== START && to !== START} />
    case MEASURE:
      return <RunMap run={run} onTown={(town) => dispatch({ type: 'lock', town })} townAction={lockable(run)} />
    case DISCOVER: {
      const failure = verdict?.failure
      if (!failure) return <RunMap run={MAIN_STEPS.at(-1)!} last={null} />
      return <RunMap map={failure.map} run={failure.run} last={null} wrong={failure.town} route={cheapestRoute(failure.map, failure.town)} />
    }
    case EXPLAIN:
      if (reason === PAYING_REASON) {
        const map = payingMap(pay)
        const end = dijkstra(map, START).at(-1)!
        const truth = bellmanFord(map, START).costs.B!
        return (
          <RunMap map={map} run={end} last={null} wrong={truth < end.tags.B!.cost ? 'B' : undefined} route={truth < end.tags.B!.cost ? ['A', 'C', 'B'] : ['A', 'B']} below={5}>
            <Controls>
              <div className="mx-auto w-full max-w-md">
                <ValueSlider label="Toll from C to B" unit="" unitName="coins" min={-5} max={4} step={1} value={pay} onChange={(toll) => dispatch({ type: 'pay', toll })} />
              </div>
            </Controls>
          </RunMap>
        )
      }
      return reason === STEPS_REASON ? (
        <RunMap run={MAIN_STEPS[shown]!} below={5}>
          <Stepper at={shown} last={MAIN_MAP.towns.length} onStep={(steps) => dispatch({ type: 'show', steps })} />
        </RunMap>
      ) : (
        <RunMap run={MAIN_STEPS[2]!} last={null} next="F" />
      )
    case APPLY: {
      const { current: job, result, answer } = challenge
      if (job.kind === 'run') {
        const done = result === 'solved'
        return <RunMap map={job.map} run={challenge.run} onTown={(town) => dispatch({ type: 'lock', town })} townAction={done ? undefined : lockable(challenge.run)} route={done ? routeTo(challenge.run, job.map.goal) : undefined} />
      }
      if (job.kind === 'tag') {
        const now = result === 'solved' ? lock(job.map, job.run, job.next) : job.run
        return <RunMap map={job.map} run={now} last={result === 'solved' ? now.last : null} next={result === 'solved' ? undefined : job.next} />
      }
      const map = withToll(job.map, job.road.from, job.road.to, answer)
      return (
        <TownMap
          map={map}
          label={LABEL}
          selected={`${job.road.from}–${job.road.to}`}
          route={result === null ? [START] : result === 'too-high' ? cheapestRoute(map, map.goal) : cheapestRoute(job.map, map.goal)}
        />
      )
    }
  }
}

const cheapestRoute = (map: RoadMap, town: string) => routeTo(dijkstra(map, START).at(-1)!, town)
