import { type Dispatch, useEffect } from 'react'
import { LessonShell } from '../../components/lesson/LessonShell'
import { LoopBench } from '../../components/loop/LoopBench'
import { MagnetRing } from '../../components/loop/MagnetRing'
import { TwoBatteries } from '../../components/loop/TwoBatteries'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, WONDER } from '../stages'
import { canContinue, type KvlAction, type KvlState, LAST_REASON, MAGNET_REASON, unlockedIn } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'The dead circuit', Page: Wonder, next: 'Follow the voltage' },
  { title: 'Move the cliff', Page: Explore, next: 'Make a prediction' },
  { title: 'What do you expect?', Page: Predict, next: 'Test it on the bench' },
  { title: 'Ask the circuit', Page: Measure, next: 'Find the pattern' },
  { title: 'Walk the loop', Page: Discover, next: 'See why it works' },
  { title: 'Why you end up level', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['What a place remembers', 'Go all the way round', 'Why the shares differ', 'Break the rule']

interface Props {
  state: KvlState
  dispatch: Dispatch<KvlAction>
}

export function KvlLesson({ state, dispatch }: Props) {
  const { stage, finished, reason, challenge, explored } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('kvl')
  }, [finished])

  return (
    <LessonShell
      question="Where do a battery’s volts go?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'kvl', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={
        stage === EXPLAIN && reason === MAGNET_REASON ? (
          <MagnetRing rate={state.fluxRate} onRate={(rate) => dispatch({ type: 'flux', rate })} />
        ) : stage === APPLY && !finished && challenge.current.kind === 'missing' ? (
          <TwoBatteries job={challenge.current} solved={challenge.result === 'solved'} />
        ) : (
          <LoopBench
            settings={state.bench}
            onChange={(changes) => dispatch({ type: 'bench', changes })}
            unlocked={unlockedIn(state)}
            landscape={stage === WONDER && !state.probed ? 'hidden' : 'shown'}
            signs={stage === DISCOVER && !state.balanced ? state.signs : undefined}
            reversed={stage === DISCOVER && state.balanced && state.signs[0] === -1}
            energy={stage === EXPLAIN && reason === 0}
            hints={stage === EXPLORE && explored.moved && !explored.half}
          />
        )
      }
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}
