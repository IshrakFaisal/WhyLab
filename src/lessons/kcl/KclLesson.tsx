import { type Dispatch, useEffect } from 'react'
import { ChargingJunction } from '../../components/junction/ChargingJunction'
import { FourWires } from '../../components/junction/FourWires'
import { JunctionBench } from '../../components/junction/JunctionBench'
import { LessonShell } from '../../components/lesson/LessonShell'
import { saveFinished } from '../../utils/progress'
import { APPLY, EXPLAIN } from '../stages'
import { canContinue, CAPACITOR_REASON, type KclAction, type KclState, kclView, LAST_REASON } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'A second coil joins in', Page: Wonder, next: 'Follow the current' },
  { title: 'Steer the current', Page: Explore, next: 'Make a prediction' },
  { title: 'What do you expect?', Page: Predict, next: 'Test it on the bench' },
  { title: 'Ask the circuit', Page: Measure, next: 'Find the pattern' },
  { title: 'Balance the fork', Page: Discover, next: 'See why it works' },
  { title: 'Why nothing goes missing', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Where charge can go', 'Why it can’t stay', 'Join the links', 'Break the rule']

interface Props {
  state: KclState
  dispatch: Dispatch<KclAction>
}

export function KclLesson({ state, dispatch }: Props) {
  const { stage, finished, reason, challenge } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('kcl')
  }, [finished])

  return (
    <LessonShell
      question="What happens to current at a fork in the wire?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'kcl', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={
        stage === EXPLAIN && reason === CAPACITOR_REASON ? (
          <ChargingJunction seconds={state.seconds} onSeconds={(seconds) => dispatch({ type: 'clock', seconds })} />
        ) : stage === APPLY && !finished && challenge.current.kind === 'missing' ? (
          <FourWires job={challenge.current} solved={challenge.result === 'solved'} />
        ) : (
          <JunctionBench settings={state.bench} onChange={(changes) => dispatch({ type: 'bench', changes })} {...kclView(state)} />
        )
      }
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}
