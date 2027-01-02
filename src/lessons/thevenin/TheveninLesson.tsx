import { type Dispatch, useEffect } from 'react'
import { BoxBench } from '../../components/boxes/BoxBench'
import type { BoxView } from '../../components/boxes/BoxModule'
import { LessonShell } from '../../components/lesson/LessonShell'
import { BOX_A, HOT_BOX } from '../../simulations/thevenin/box'
import { formatResistance } from '../../utils/format'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, WONDER } from '../stages'
import { BATTERY_OUT, canContinue, fittedStandIn, LAST_REASON, MATCH, type TheveninAction, type TheveninState, TUNGSTEN, unlockedIn } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'Two sealed boxes', Page: Wonder, next: 'Look for a difference' },
  { title: 'Tell them apart', Page: Explore, next: 'Make a prediction' },
  { title: 'What do you expect?', Page: Predict, next: 'Test it on the bench' },
  { title: 'Question the boxes', Page: Measure, next: 'Find the pattern' },
  { title: 'Build your own box', Page: Discover, next: 'See why it works' },
  { title: 'Why one battery and one coil are enough', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Find the 12 V', 'Find the straight line', 'Find the 4 Ω', 'Break the rule']

interface Props {
  state: TheveninState
  dispatch: Dispatch<TheveninAction>
}

export function TheveninLesson({ state, dispatch }: Props) {
  const { stage, finished, reason, explored } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('thevenin')
  }, [finished])

  return (
    <LessonShell
      question="Can you tell two boxes apart from outside?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'thevenin', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={
        <BoxBench
          settings={state.bench}
          onChange={(changes) => dispatch({ type: 'bench', changes })}
          onBuild={(changes) => dispatch({ type: 'build', changes })}
          unlocked={unlockedIn(state)}
          boxes={boxesFor(state)}
          blind={metersOff(state)}
          batteryOut={stage === EXPLAIN && reason === BATTERY_OUT}
          hints={stage === EXPLORE && explored.loads.length === 0}
        />
      }
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

/** The meters stay off while their readings would give an answer away. */
function metersOff({ stage, finished, compared, challenge }: TheveninState): boolean {
  if (stage === WONDER) return !compared
  return stage === APPLY && !finished && challenge.current.kind !== 'foretell' && challenge.result === null
}

/** The boxes on the bench at each point of the lesson. */
function boxesFor(state: TheveninState): BoxView[] {
  const { stage, finished, reason, build, challenge } = state
  const boxA: BoxView = { name: 'Box A', contents: { kind: 'network', network: BOX_A } }
  const yours: BoxView = { name: 'Your box', contents: { kind: 'build', build }, editable: true }
  if (stage === DISCOVER) return [{ ...boxA, sealed: true }, yours]
  if (stage === EXPLAIN && reason === TUNGSTEN) {
    const standIn = fittedStandIn(state.fit)
    return [
      { name: 'Tungsten box', contents: { kind: 'hot', network: HOT_BOX } },
      { name: 'Its stand-in', contents: { kind: 'stand-in', standIn }, sealed: true, note: `${standIn.voltage.toFixed(1)} V, ${formatResistance(standIn.resistance)} Ω` },
    ]
  }
  if (stage === APPLY && !finished) {
    const { current } = challenge
    if (current.kind === 'foretell') return [{ name: 'Supply', contents: { kind: 'build', build: current.hidden }, sealed: true }]
    const box: BoxView = { name: current.kind === 'replace' ? 'Old box' : 'Box', contents: { kind: 'network', network: current.box } }
    return current.kind === 'replace' ? [box, yours] : [box]
  }
  if (stage === EXPLAIN || finished) return [boxA, yours]
  // Box B holds what students later build, so they compare the real thing from the start.
  return [
    { ...boxA, sealed: true },
    { name: 'Box B', contents: { kind: 'build', build: MATCH }, sealed: true },
  ]
}
