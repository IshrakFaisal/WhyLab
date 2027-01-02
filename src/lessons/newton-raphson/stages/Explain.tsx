import type { ReactNode } from 'react'
import { GapPlot } from '../../../components/curve/GapPlot'
import { Letter, LiveStep, Next, Ratio } from '../../../components/curve/Symbols'
import { Blank } from '../../../components/ui/Blank'
import { Button } from '../../../components/ui/Button'
import { Kind, Note } from '../../../components/ui/Note'
import { gapsOf } from '../../../simulations/newton-raphson/bench'
import { formulaOf } from '../../../simulations/newton-raphson/curves'
import { lineAt } from '../../../simulations/newton-raphson/lines'
import { CLOSE, covered, START_CLAIMS } from '../../../simulations/newton-raphson/starts'
import { formatReading } from '../../../utils/format'
import { GAP_REASON, LOST_REASON, type NewtonState, UPRIGHT, WHY } from '../lesson'
import type { StageProps } from './StageProps'

const STEPS: { title: string; kind: string; line: ReactNode; body: ReactNode }[] = [
  {
    title: 'Up close, a curve is nearly straight',
    kind: 'What makes it possible',
    line: 'curve ≈ straight line, close to the guess',
    body: 'Zoom in on the point of contact. The bend fades, and the curve and the rod become hard to tell apart. So close to the guess, the rod can stand in for the curve.',
  },
  {
    title: 'The slope sets the run',
    kind: 'Definition of slope',
    line: (
      <>
        <Letter q="s" /> = <Letter q="f" /> ÷ run
      </>
    ),
    body: 'Slope is height gained for each step to the right. From the curve down to the rail, the rod loses a height f over some run. Here it loses 2 at a slope of 4.',
  },
  {
    title: 'So step back by the run',
    kind: 'Result: it follows from the slope',
    line: (
      <>
        <Next /> = <Letter q="x" /> − <Ratio />
      </>
    ),
    body: 'Turn that round: the run is f ÷ s. Step back by it, and the rod is at height 0. Below the rail f is negative, so the step goes the other way by itself.',
  },
  {
    title: 'Why the right digits double',
    kind: 'Result, for x² − 2',
    line: null,
    body: 'Follow the lines and watch the distance from the crossing.',
  },
  {
    title: 'When the lines get lost',
    kind: 'Limit: where you start',
    line: null,
    body: 'The formula is right for every line. But do the lines always lead to a crossing? Finish the sentence and test it.',
  },
]

export function Explain({ state, dispatch }: StageProps) {
  const { reason } = state
  const { title, kind, line, body } = STEPS[reason]!
  return (
    <>
      {reason === 0 && <p>Your formula survived every test. Now see why it has to.</p>}
      {reason > 0 && reason < GAP_REASON && (
        <ol className="space-y-2" aria-label="Links so far">
          {STEPS.slice(0, reason).map((earlier) => (
            <li key={earlier.title} className="border-b border-line pb-2 text-[15px] text-muted">
              {earlier.line}
            </li>
          ))}
        </ol>
      )}
      <div key={reason} className="animate-enter space-y-3 motion-reduce:animate-none">
        <div>
          <Kind>{kind}</Kind>
          <h3 className="text-xl font-semibold">{title}</h3>
        </div>
        {line && <div className="text-xl font-medium">{line}</div>}
        <p>{body}</p>
        {reason === GAP_REASON - 1 && (
          <div className="plate">
            <LiveStep line={lineAt(WHY)} />
          </div>
        )}
        {reason === GAP_REASON && <Gaps state={state} />}
        {reason === LOST_REASON && <Lost state={state} dispatch={dispatch} />}
      </div>
    </>
  )
}

function Gaps({ state: { bench } }: { state: NewtonState }) {
  const gaps = gapsOf(bench)
  return (
    <>
      <GapPlot gaps={gaps} rounds={5} />
      {gaps.length > 2 ? (
        <p>
          On this curve, each new distance is exactly the old one <strong>squared</strong>, divided by twice the old guess. Square something like 0.001 and you get 0.000 001. Three right decimals become about six.
        </p>
      ) : (
        <p className="text-[15px] text-muted">Each mark down the side is a thousand times smaller than the one above it.</p>
      )}
    </>
  )
}

function Lost({ state, dispatch }: StageProps) {
  const { claim, tested, failure } = state.lost
  const showing = state.bench.spec.kind === UPRIGHT.spec.kind
  return (
    <>
      <p className="text-lg leading-loose font-medium">
        The lines reach a crossing from <Blank name="Which starts work" value={claim} options={START_CLAIMS} onChange={(value) => dispatch({ type: 'claim', claim: value })} />
      </p>
      <Button disabled={!claim || tested} onClick={() => dispatch({ type: 'testClaim' })}>
        {claim ? `Test it on ${covered(claim).length} starts` : 'Test it'}
      </Button>
      <Note>
        {!tested ? null : failure?.run.outcome === 'flat' ? (
          <p>
            <strong>Broken by a level spot.</strong> On {formulaOf(failure.at.spec)}, start at {formatReading(failure.at.start)}. The slope is 0, so f ÷ s has no answer and the line never comes down.
          </p>
        ) : failure ? (
          <p>
            <strong>Broken by a loop.</strong> It held for {failure.passed} starts. Then, on {formulaOf(failure.at.spec)} from {formatReading(failure.at.start)}, the lines go 0, 1, 0, 1, for ever. A crossing exists, at −1.769, but
            they never find it.
          </p>
        ) : showing ? (
          <p>
            <strong>Lost, however close you start.</strong> At its crossing, ∛x stands straight up, so no slope fits it there. Each line lands twice as far out, on the other side. Follow a few and see.
          </p>
        ) : (
          <p>
            <strong>No test start broke it.</strong> Here “close” meant within {CLOSE}. It has also been proved: a smooth curve that slants where it crosses always has a close enough start, though how close depends on the curve. If it doesn’t slant there, the promise can fail.
          </p>
        )}
      </Note>
      {tested && !failure && !showing && (
        <Button variant="quiet" onClick={() => dispatch({ type: 'load', at: UPRIGHT })}>
          Show me a curve that stands up
        </Button>
      )}
    </>
  )
}
