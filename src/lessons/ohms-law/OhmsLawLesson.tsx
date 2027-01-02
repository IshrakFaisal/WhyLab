import { type Dispatch, useEffect } from 'react'
import { Bench } from '../../components/bench/Bench'
import { TwoCoils } from '../../components/bench/TwoCoils'
import { LessonShell } from '../../components/lesson/LessonShell'
import { saveFinished } from '../../utils/progress'
import { EXPLAIN, WONDER } from '../stages'
import { benchView, canContinue, LAST_REASON, type LessonAction, type LessonState } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'One battery, two coils', Page: Wonder, next: 'Find out why' },
  { title: 'Get your hands on it', Page: Explore, next: 'Make a prediction' },
  { title: 'What do you expect?', Page: Predict, next: 'Test it on the bench' },
  { title: 'Ask the circuit', Page: Measure, next: 'Find the pattern' },
  { title: 'Find the hidden number', Page: Discover, next: 'See why it works' },
  { title: 'Why the rule works', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['What the push does', 'What current counts', 'Join the links', 'Break the rule']

interface Props {
  state: LessonState
  dispatch: Dispatch<LessonAction>
}

export function OhmsLawLesson({ state, dispatch }: Props) {
  const { stage, finished, reason } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('ohms-law')
  }, [finished])

  const coilsClosed = finished || state.bench.closed
  const view = benchView(state)

  return (
    <LessonShell
      question="What sets the current in a wire?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'ohms-law', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={
        stage === WONDER || (finished && state.ending !== 'found') ? (
          <TwoCoils
            closed={coilsClosed}
            onToggle={view.unlocked.closed && !coilsClosed ? () => dispatch({ type: 'bench', changes: { closed: true } }) : undefined}
          />
        ) : (
          <Bench settings={state.bench} onChange={(changes) => dispatch({ type: 'bench', changes })} {...view} />
        )
      }
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}
