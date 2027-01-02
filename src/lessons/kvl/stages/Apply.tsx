import type { ReactNode } from 'react'
import { LiveLoop } from '../../../components/loop/Symbols'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { netVoltage, readLoop } from '../../../simulations/kvl/loop'
import { formatCurrent, formatQuantity } from '../../../utils/format'
import { type Challenge, CHALLENGES, type MissingJob, type Outcome, walkEnd } from '../challenges'
import { formatVolts } from '../readings'
import type { StageProps } from './StageProps'

const volts = (value: number) => <Value q="V">{formatQuantity(value)} V</Value>

export function Apply({ state, dispatch }: StageProps) {
  if (state.finished) return <Finished state={state} dispatch={dispatch} />
  const { index, seed, current: job, result, guess } = state.challenge
  const solved = result === 'solved'
  return (
    <>
      <div key={`${index}-${seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief job={job} />
      </div>
      {job.kind === 'missing' && (
        <>
          <ValueSlider
            label="Bottom coil’s voltage"
            unit="V"
            unitName="volts"
            min={0}
            max={16}
            step={0.5}
            value={guess}
            onChange={(value) => dispatch({ type: 'guess', volts: value })}
            disabled={solved}
          />
          {!solved && (
            <Button disabled={guess === 0} onClick={() => dispatch({ type: 'checkGuess' })}>
              Check my answer
            </Button>
          )}
        </>
      )}
      <Note>
        {result &&
          (job.kind === 'missing' ? (
            <MissingFeedback job={job} guess={guess} solved={solved} />
          ) : (
            <LoopFeedback job={job} state={state} result={result} />
          ))}
      </Note>
      <div className="flex flex-wrap gap-2">
        {solved && (
          <Button onClick={() => dispatch({ type: 'nextChallenge' })}>
            {index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}
          </Button>
        )}
        {result && !solved && job.kind !== 'missing' && <Button onClick={() => dispatch({ type: 'retry' })}>Try again</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new numbers
        </Button>
      </div>
    </>
  )
}

function Brief({ job }: { job: Challenge }) {
  const test = 'Work it out first, set the bench, then close the switch to test your answer.'
  let title: string
  let text: ReactNode
  switch (job.kind) {
    case 'missing':
      title = 'Find the missing voltage'
      text = 'This loop has two batteries, and the bottom coil’s meter has failed. Check which way round the second battery sits, then work out what the meter should read.'
      break
    case 'tap':
      title = 'Power a small sensor'
      text = (
        <>
          A sensor needs {volts(job.target)}, but you only have a 12&nbsp;V battery. Connect it across coil 3. Coils 1 and 2
          are fixed at <Value q="R">{job.fixed[0]} Ω</Value> and <Value q="R">{job.fixed[1]} Ω</Value>, so set coil 3 to
          give it the right voltage. {test}
        </>
      )
      break
    case 'build':
      title = 'Build a loop to order'
      text = (
        <>
          Coils 1, 2 and 3 must drop {volts(job.drops[0])}, {volts(job.drops[1])} and {volts(job.drops[2])}, with{' '}
          <Value q="I">{formatQuantity(job.current)} A</Value> flowing. Choose the battery and all three coils. {test}
        </>
      )
  }
  return (
    <>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p>{text}</p>
    </>
  )
}

function MissingFeedback({ job, guess, solved }: { job: MissingJob; guess: number; solved: boolean }) {
  const end = walkEnd(job, guess)
  if (solved) {
    return (
      <>
        <p className="text-lg font-semibold">Back to the start, level.</p>
        <p className="mt-1">
          {job.opposing ? 'The second battery faces the first, so it takes you down, not up.' : 'Both batteries lift you, and the coils bring you back.'}
        </p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">The walk doesn’t close.</p>
      <p className="mt-1">
        With your answer, it ends {volts(Math.abs(end))} {end > 0 ? 'above' : 'below'} its start. Go round again from the
        first battery, and add each rise and drop.
      </p>
    </>
  )
}

function LoopFeedback({ job, state, result }: { job: Exclude<Challenge, MissingJob>; state: StageProps['state']; result: Outcome }) {
  const { supply, current, drops } = readLoop({ ...state.bench, closed: true })
  const measured = (value: number) => <Value q="V">{formatVolts(value)} V</Value>
  if (job.kind === 'tap') {
    return (
      <>
        <p className="text-lg font-semibold">{result === 'solved' ? 'Exactly what the sensor needs.' : result === 'too-high' ? 'Too much for the sensor.' : 'Not enough for the sensor.'}</p>
        <p className="mt-1">
          Coil 3 takes {measured(drops[2])}, and the other two take {measured(drops[0] + drops[1])}.
          {result !== 'solved' && ' First find what coils 1 and 2 must take together. That gives you the current.'}
        </p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">
        {result === 'solved' ? 'Built to order.' : result === 'wrong-battery' ? 'Wrong battery.' : 'Right battery, wrong coils.'}
      </p>
      <p className="mt-1">
        {result === 'wrong-battery' ? (
          <>
            Yours supplies {measured(supply)}. The three drops you need have to add up to the battery’s voltage.
          </>
        ) : (
          <>
            The coils drop {measured(drops[0])}, {measured(drops[1])} and {measured(drops[2])} at <Value q="I">{formatCurrent(current)} A</Value>.
            {result !== 'solved' && ' Divide each voltage you need by the current.'}
          </>
        )}
      </p>
    </>
  )
}

function Finished({ state, dispatch }: StageProps) {
  const { supply, drops, gap } = readLoop(state.bench)
  return (
    <Ending
      concept="kvl"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveLoop supply={supply} drops={drops} />}
    >
      <p>So why did the dead circuit’s gap hold all 12&nbsp;V? You can answer that now.</p>
      <ol className="space-y-3">
        <li className="border-b border-line pb-3">
          No current flows, so each coil drops 0&nbsp;A&nbsp;×&nbsp;4&nbsp;Ω&nbsp;= {volts(netVoltage(drops))}.
        </li>
        <li className="border-b border-line pb-3">
          The loop must still come back to its starting level: {volts(supply)} up, so {volts(gap)} down.
        </li>
        <li className="border-b border-line pb-3">The open gap is the only place left for the drop.</li>
      </ol>
      <p>
        {state.hunch === 'all' ? 'Your first hunch was right, and now you know why. ' : ''}
        It’s also why an open switch on a mains circuit is dangerous. With nothing running, the full voltage is waiting
        across the gap.
      </p>
    </Ending>
  )
}
