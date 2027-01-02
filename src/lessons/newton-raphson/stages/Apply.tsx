import type { ReactNode } from 'react'
import { LiveStep } from '../../../components/curve/Symbols'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { guessOf } from '../../../simulations/newton-raphson/bench'
import { crossings, formulaOf } from '../../../simulations/newton-raphson/curves'
import { lineAt } from '../../../simulations/newton-raphson/lines'
import { formatReading } from '../../../utils/format'
import { type Challenge, CHALLENGES, DIALS, RESCUE_LINES } from '../challenges'
import { type NewtonState, OPENING_LINES } from '../lesson'
import type { StageProps } from './StageProps'

const ANSWER = {
  land: { label: 'The line lands at', button: 'Check my answer' },
  root: { label: 'The next guess', button: 'Check my answer' },
  rescue: { label: 'Start', button: `Follow ${RESCUE_LINES} lines` },
}

export function Apply({ state, dispatch }: StageProps) {
  if (state.finished) return <Finished state={state} dispatch={dispatch} />
  const { index, seed, current: job, answer, result } = state.challenge
  const solved = result === 'solved'
  const { button, label } = ANSWER[job.kind]
  const shown = Math.max(DIALS[job.kind].min, answer)
  return (
    <>
      <div key={`${index}-${seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief job={job} />
      </div>
      <ValueSlider label={label} unit="" unitName="" {...DIALS[job.kind]} value={shown} onChange={(value) => dispatch({ type: 'answer', value })} disabled={solved} />
      {!solved && (
        <Button disabled={result !== null} onClick={() => dispatch({ type: 'check' })}>
          {button}
        </Button>
      )}
      <Note>{result && <Feedback challenge={state.challenge} />}</Note>
      <div className="flex flex-wrap gap-2">
        {solved && <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new numbers
        </Button>
      </div>
    </>
  )
}

const f = formatReading

function Brief({ job: { kind, at } }: { job: Challenge }) {
  const { height, slope, x } = lineAt(at)
  const briefs: Record<Challenge['kind'], { title: string; text: string }> = {
    land: { title: 'Call the landing', text: `At ${f(x)}, this curve’s height is ${f(height)} and its slope is ${f(slope)}. Where does the line meet the rail?` },
    root: {
      title: 'A calculator with no √ key',
      text: `You need √${f(at.spec.c)}. Use the curve ${formulaOf(at.spec)}, whose slope at any x is 2x. Your first guess is ${f(x)}. Work out the next one.`,
    },
    rescue: { title: 'Rescue a lost start', text: `On ${formulaOf(at.spec)}, ${RESCUE_LINES} lines from 0 get you nowhere near the crossing. Choose a start that reaches it in ${RESCUE_LINES}.` },
  }
  const { title, text } = briefs[kind]
  return (
    <>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p>{text}</p>
    </>
  )
}

const inBrackets = (value: number) => (value < 0 ? `(${f(value)})` : f(value))

function Feedback({ challenge: { current: job, answer, result } }: { challenge: NewtonState['challenge'] }): ReactNode {
  const { kind, at } = job
  const { x, height, slope } = lineAt(at)
  const sum = `${f(x)} − ${inBrackets(height)} ÷ ${f(slope)} = ${f(job.answer)}`
  if (result === 'solved') {
    if (kind === 'land')
      return (
        <p>
          <strong>Right.</strong> {sum}. {height < 0 ? 'Below the rail, the step goes up the curve.' : ''}
        </p>
      )
    if (kind === 'root')
      return (
        <p>
          <strong>Right.</strong> The height is {f(x)}² − {f(at.spec.c)} = {f(height)} and the slope is {f(slope)}, so {sum}. The true root is {Math.sqrt(at.spec.c).toFixed(4)}. That is one line, done by hand.
        </p>
      )
    return (
      <p>
        <strong>Rescued.</strong> From {f(answer)}, the lines reach {f(crossings(at.spec)[0]!)}. {answer < -0.82 ? 'You started beyond both bends of the curve, where every line leads straight in.' : 'The first lines wandered, but they found it in time.'}
      </p>
    )
  }
  if (result === 'lost')
    return (
      <p>
        <strong>Still lost.</strong> After {RESCUE_LINES} lines from {f(answer)} the guess is not at the crossing. Look where the brass curve meets the rail, and start nearer to it.
      </p>
    )
  const way = result === 'too-high' ? 'high' : 'low'
  return (
    <p>
      <strong>Too {way}.</strong> Divide the height by the slope to get the run. Then take it away from {f(x)}.
      {height < 0 ? ' The height is negative here, and taking away a negative adds.' : ''}
    </p>
  )
}

function Finished({ state, dispatch }: StageProps) {
  return (
    <Ending
      concept="newton-raphson"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveStep line={lineAt({ spec: state.bench.spec, start: guessOf(state.bench) })} />}
    >
      <p>No fraction is exactly √2. Yet {OPENING_LINES} straight lines gave you eleven right decimals. How?</p>
      <p>
        Each line treats the curve as straight, which is a little wrong. But the closer you are, the straighter the curve looks. So every line lands nearer, and the next one starts from a better place.
      </p>
      <dl className="space-y-3">
        {[
          ['First guess', '1'],
          ['After two lines', '1.4167'],
          ['After four lines', '1.41421356237'],
        ].map(([name, figure]) => (
          <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line pb-3">
            <dt>{name}</dt>
            <dd className="font-mono text-lg font-bold">{figure}</dd>
          </div>
        ))}
      </dl>
      <p>
        {state.hunch !== null && state.hunch < 11 ? `You expected about ${state.hunch}. ` : ''}Engineers solve equations this way every day, often ones with no exact answer to write down.
      </p>
    </Ending>
  )
}
