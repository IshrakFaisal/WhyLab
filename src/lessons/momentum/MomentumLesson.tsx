import { type Dispatch, useEffect } from 'react'
import { LessonShell } from '../../components/lesson/LessonShell'
import { ledgers } from '../../components/track/Ledger'
import { TrackBench } from '../../components/track/TrackBench'
import { Controls } from '../../components/bench/Controls'
import { Track } from '../../components/track/Track'
import { ValueSlider } from '../../components/ValueSlider'
import { type Dial, speedsAfter } from '../../simulations/momentum/crashes'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { canContinue, ENERGY_REASON, FRICTION_REASON, jobCrash, LAST_REASON, type MomentumAction, type MomentumState } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'Two ways to crash', Page: Wonder, next: 'Crash them yourself' },
  { title: 'Change the crash', Page: Explore, next: 'Make a prediction' },
  { title: 'Before you let go', Page: Predict, next: 'Test it on the track' },
  { title: 'Keep a crash log', Page: Measure, next: 'Find the pattern' },
  { title: 'What can’t a crash change?', Page: Discover, next: 'See why it works' },
  { title: 'Why nothing goes missing', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Time the push', 'Add the two changes', 'Look at the energy', 'Add friction']

interface Props {
  state: MomentumState
  dispatch: Dispatch<MomentumAction>
}

export function MomentumLesson({ state, dispatch }: Props) {
  const { stage, finished, reason } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('momentum')
  }, [finished])

  return (
    <LessonShell
      question="What stays the same when two carts crash?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'momentum', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={<LessonTrack state={state} dispatch={dispatch} />}
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

const NAME = 'Momentum'

function LessonTrack({ state, dispatch }: Props) {
  const { stage, crash, phase, reason, friction } = state
  const shared = {
    crash,
    phase,
    onSettle: () => dispatch({ type: 'settle' }),
    onDial: (key: Dial, value: number) => dispatch({ type: 'dial', key, value }),
  }
  const onLaunch = () => dispatch({ type: 'launch' })

  if (state.finished)
    return state.ending === 'found' ? (
      <TrackBench {...shared} dials={['m1', 'm2', 'v2', 'e']} onLaunch={onLaunch} foot={ledgers({ crash, after: speedsAfter(crash), name: NAME })} />
    ) : (
      <TrackBench {...shared} onLaunch={onLaunch} />
    )

  switch (stage) {
    case WONDER:
      return <TrackBench {...shared} onLaunch={state.hunch ? onLaunch : undefined} />
    case EXPLORE:
      return <TrackBench {...shared} dials={['m1', 'm2', 'e']} onLaunch={onLaunch} />
    case PREDICT:
      return <TrackBench {...shared} />
    case MEASURE:
      return <TrackBench {...shared} dials={['m1', 'm2', 'v2', 'e']} onLaunch={onLaunch} />
    case DISCOVER:
      return <TrackBench {...shared} onLaunch={onLaunch} foot={state.found ? ledgers({ crash, after: speedsAfter(crash), name: 'Mass × velocity' }) : undefined} />
    case EXPLAIN: {
      if (reason < 2) return <Track crash={crash} phase="contact" pushes caption="The arrows show the push between the carts while they touch. Their length is only for show." />
      const rubbing = reason === FRICTION_REASON
      const after = speedsAfter(crash, rubbing ? friction : 0)
      const settled = phase === 'done' || !rubbing
      return (
        <TrackBench
          {...shared}
          friction={rubbing ? friction : 0}
          dials={reason === ENERGY_REASON ? ['e'] : []}
          onLaunch={onLaunch}
          foot={ledgers({ crash, after: settled ? after : crash, name: NAME, energy: reason === ENERGY_REASON, friction: rubbing && settled })}
          extra={
            rubbing && (
              <Controls>
                <div className="mx-auto w-full max-w-md">
                  <ValueSlider label="Friction coefficient" unit="" unitName="" min={0} max={0.4} step={0.05} value={friction} onChange={(value) => dispatch({ type: 'friction', value })} disabled={phase === 'moving'} />
                </div>
              </Controls>
            )
          }
        />
      )
    }
    case APPLY: {
      const { challenge } = state
      const { kind } = challenge.current
      return <TrackBench {...shared} crash={jobCrash(challenge)} mystery={kind === 'mystery' && challenge.result !== 'solved'} />
    }
  }
}
