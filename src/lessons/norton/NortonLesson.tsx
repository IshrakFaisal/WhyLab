import { type Dispatch, useEffect } from 'react'
import { BoxBench } from '../../components/boxes/BoxBench'
import type { BoxView } from '../../components/boxes/BoxModule'
import { LessonShell } from '../../components/lesson/LessonShell'
import { LOAD_FROM_WIRE } from '../../simulations/norton/box'
import { BOX_A } from '../../simulations/thevenin/box'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, WONDER } from '../stages'
import { MATCH as BOX_B } from '../thevenin/lesson'
import { canContinue, LAST_REASON, type NortonAction, type NortonState, SOURCES_OFF, SUNLIGHT, THREE_BOXES, unlockedIn } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'A wire across the box', Page: Wonder, next: 'Connect real loads' },
  { title: 'Spend the 3 A', Page: Explore, next: 'Make a prediction' },
  { title: 'What do you expect?', Page: Predict, next: 'Test it on the bench' },
  { title: 'Follow the current', Page: Measure, next: 'Find the pattern' },
  { title: 'Build a box with no battery', Page: Discover, next: 'See why it works' },
  { title: 'Why a steady source can stand in', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Find the missing current', 'Find the 4 Ω', 'Compare all three', 'Break the rule']

interface Props {
  state: NortonState
  dispatch: Dispatch<NortonAction>
}

export function NortonLesson({ state, dispatch }: Props) {
  const { stage, finished, reason, explored } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('norton')
  }, [finished])

  return (
    <LessonShell
      question="How much current will a wire carry?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'norton', step: state.ending } : undefined}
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
          range={LOAD_FROM_WIRE}
          boxes={boxesFor(state)}
          blind={stage === APPLY && !finished && state.challenge.current.kind !== 'fuse' && state.challenge.result === null}
          batteryOut={stage === EXPLAIN && reason === SOURCES_OFF}
          hints={stage === EXPLORE && explored.loads.length === 0}
        />
      }
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

/** The boxes on the bench at each point of the lesson. */
function boxesFor(state: NortonState): BoxView[] {
  const { stage, finished, reason, build, challenge } = state
  const boxA: BoxView = { name: 'Box A', contents: { kind: 'network', network: BOX_A } }
  const boxB: BoxView = { name: 'Box B', contents: { kind: 'build', build: BOX_B } }
  const yours: BoxView = { name: 'Your box', contents: { kind: 'steady', steady: build }, editable: true }
  if (stage === WONDER) return [boxA]
  if (stage === DISCOVER) return [{ ...boxA, sealed: true }, yours]
  if (stage === EXPLAIN) {
    if (reason === THREE_BOXES) return [boxA, boxB, yours]
    if (reason === SUNLIGHT) return [{ name: 'Solar panel', contents: { kind: 'panel' } }, { ...yours, name: 'Its stand-in', editable: false }]
    return [boxA, yours]
  }
  if (stage === APPLY) {
    const { current } = challenge
    if (finished) return [boxA, boxB, yours]
    if (current.kind === 'fuse') return [{ name: 'Supply', contents: { kind: 'build', build: current.hidden }, sealed: true }]
    if (current.kind === 'share') return [{ name: 'Driver', contents: { kind: 'steady', steady: current.box } }]
    return [{ name: 'Old box', contents: { kind: 'network', network: current.box } }, yours]
  }
  return [{ ...boxA, sealed: true }]
}
