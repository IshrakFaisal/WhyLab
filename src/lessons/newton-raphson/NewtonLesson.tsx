import { type Dispatch, useEffect } from 'react'
import { Controls } from '../../components/bench/Controls'
import { Curve } from '../../components/curve/Curve'
import { CurveBench } from '../../components/curve/CurveBench'
import { LessonShell } from '../../components/lesson/LessonShell'
import { ValueSlider } from '../../components/ValueSlider'
import { CURVES } from '../../simulations/newton-raphson/curves'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { canContinue, GAP_REASON, LAST_REASON, LOST_REASON, type NewtonAction, type NewtonState, OPENING_LINES, ZOOM_REASON } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

const PAGES = [
  { title: 'A number no fraction can hit', Page: Wonder, next: 'Choose your own start' },
  { title: 'Start anywhere you like', Page: Explore, next: 'Make a prediction' },
  { title: 'Where will it land?', Page: Predict, next: 'Follow the lines' },
  { title: 'Measure the lines', Page: Measure, next: 'Find the pattern' },
  { title: 'What is the next guess?', Page: Discover, next: 'See why it works' },
  { title: 'Why a straight line knows', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Use the slope', 'Work out the step', 'Watch the digits', 'Find where it fails']
const MAX_ZOOM = 30

interface Props {
  state: NewtonState
  dispatch: Dispatch<NewtonAction>
}

export function NewtonLesson({ state, dispatch }: Props) {
  const { stage, finished, reason } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('newton-raphson')
  }, [finished])

  return (
    <LessonShell
      question="How do you find a number that no fraction can hit?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'newton-raphson', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={<LessonCurve state={state} dispatch={dispatch} />}
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

function LessonCurve({ state, dispatch }: Props) {
  const { stage, bench, reason, zoom, verdict } = state
  const shared = { at: bench, rounds: bench.rounds, stuck: bench.stuck }
  const onFollow = () => dispatch({ type: 'follow' })
  const onBack = () => dispatch({ type: 'back' })
  const onStart = (value: number) => dispatch({ type: 'start', value })

  if (state.finished)
    return state.ending === 'found' ? (
      <CurveBench {...shared} counter onFollow={onFollow} onBack={onBack} onStart={onStart} lift={{ ...CURVES[bench.spec.kind].c!, onChange: (c) => dispatch({ type: 'lift', c }) }} />
    ) : (
      <Curve {...shared} counter />
    )

  switch (stage) {
    case WONDER:
      return <CurveBench {...shared} counter onFollow={state.hunch && bench.rounds < OPENING_LINES ? onFollow : undefined} />
    case EXPLORE:
      return <CurveBench {...shared} counter onFollow={onFollow} onBack={onBack} onStart={onStart} />
    case PREDICT:
      return <Curve {...shared} />
    case MEASURE:
      return <CurveBench {...shared} onFollow={onFollow} onBack={onBack} onStart={onStart} />
    case DISCOVER:
      return <Curve {...shared} quiet={verdict !== null} triangle={state.found ? 'step' : undefined} claim={verdict?.claim.ok ? verdict.claim.value : null} />
    case EXPLAIN:
      if (reason === ZOOM_REASON)
        return (
          <Curve {...shared} zoom={zoom} triangle="run" quiet below={5.5}>
            <Controls>
              <div className="mx-auto w-full max-w-md">
                <ValueSlider label="Zoom" unit="×" unitName="times" min={1} max={MAX_ZOOM} step={1} value={zoom} onChange={(value) => dispatch({ type: 'zoom', value })} />
              </div>
            </Controls>
          </Curve>
        )
      if (reason < GAP_REASON) return <Curve {...shared} triangle={reason === 1 ? 'run' : 'step'} />
      if (reason === LOST_REASON) return <CurveBench {...shared} onFollow={onFollow} onBack={onBack} onStart={onStart} />
      return <CurveBench {...shared} counter onFollow={onFollow} onBack={onBack} />
    case APPLY:
      return <Curve {...shared} />
  }
}
