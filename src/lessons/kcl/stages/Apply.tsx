import type { ReactNode } from 'react'
import { LiveFork } from '../../../components/junction/Symbols'
import { ValueSlider } from '../../../components/ValueSlider'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { readJunction } from '../../../simulations/kcl/junction'
import { formatCurrent, formatQuantity } from '../../../utils/format'
import { type Challenge, CHALLENGES, type Direction, missingTotals, type MissingJob, type Outcome } from '../challenges'
import type { StageProps } from './StageProps'

const TIMES = { 2: 'twice', 3: 'three times', 4: 'four times' } as Record<number, string>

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
          <Choices
            legend="In the bottom wire, charge is:"
            layout="grid grid-cols-2 gap-2"
            options={[
              { value: 'in', label: 'Arriving' },
              { value: 'out', label: 'Leaving' },
            ]}
            value={guess.direction}
            onChange={(direction: Direction) => dispatch({ type: 'guess', guess: { direction } })}
            disabled={solved}
          />
          <ValueSlider
            label="Current"
            unit="A"
            unitName="amperes"
            min={0}
            max={6}
            step={0.1}
            value={guess.current}
            onChange={(current) => dispatch({ type: 'guess', guess: { current } })}
            disabled={solved}
          />
          {!solved && (
            <Button disabled={guess.current === 0} onClick={() => dispatch({ type: 'checkGuess' })}>
              Check my answer
            </Button>
          )}
        </>
      )}
      <Note>{result && (job.kind === 'missing' ? <MissingFeedback job={job} guess={guess} result={result} /> : <CoilFeedback job={job} state={state} result={result} />)}</Note>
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
  const amps = (value: number) => <Value q="I">{formatQuantity(value)} A</Value>
  const test = 'Work it out first, set the bench, then close the main switch to test your answer.'
  let title: string
  let text: ReactNode
  switch (job.kind) {
    case 'missing':
      title = 'Replace a broken meter'
      text = 'Four wires meet in a junction box, and one meter has failed. Without touching the circuit, work out what it should read.'
      break
    case 'fuse':
      title = 'Add a heater, keep the fuse'
      text = (
        <>
          A <Value q="R">{job.first} Ω</Value> heater already runs on 12 V. The main wire has a {amps(job.limit)} fuse. Get
          the most you can from a second heater without blowing it. {test}
        </>
      )
      break
    case 'pair':
      title = 'Share out the current'
      text = (
        <>
          Two plant heaters must take {amps(job.total)} in total, with branch 1 carrying {TIMES[job.times]} as much as
          branch 2. Set both coils on the 12 V battery. {test}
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

function MissingFeedback({ job, guess, result }: { job: MissingJob; guess: StageProps['state']['challenge']['guess']; result: Outcome }) {
  const { arriving, leaving } = missingTotals(job, guess)
  return (
    <>
      <p className="text-lg font-semibold">
        {result === 'solved' ? 'Balanced.' : result === 'wrong-way' ? 'Check the direction.' : result === 'too-high' ? 'Too much.' : 'Not enough.'}
      </p>
      <p className="mt-1">
        With your answer, <Value q="I">{formatQuantity(Number(arriving.toFixed(1)))} A</Value> arrives and{' '}
        <Value q="I">{formatQuantity(Number(leaving.toFixed(1)))} A</Value> leaves.
        {result !== 'solved' && ' The two should be equal.'}
      </p>
    </>
  )
}

const HEADLINE: Record<Exclude<Challenge['kind'], 'missing'>, Partial<Record<Outcome, string>>> = {
  fuse: { solved: 'As much as the fuse allows.', blown: 'The fuse blew.', 'too-low': 'Safe, but there is current to spare.' },
  pair: { solved: 'Shared exactly as asked.', 'too-high': 'Too much in total.', 'too-low': 'Too little in total.', 'wrong-split': 'Right total, wrong split.' },
}
const HINT: Record<Exclude<Challenge['kind'], 'missing'>, Partial<Record<Outcome, string>>> = {
  fuse: {
    blown: 'Take the first heater’s current from the fuse limit. What is left is for branch 2.',
    'too-low': 'Take the first heater’s current from the fuse limit, then divide 12 V by what is left.',
  },
  pair: {
    'too-high': 'Split the total into shares first, then find each coil from 12 V.',
    'too-low': 'Split the total into shares first, then find each coil from 12 V.',
    'wrong-split': 'Less resistance carries more current.',
  },
}

function CoilFeedback({ job, state, result }: { job: Exclude<Challenge, MissingJob>; state: StageProps['state']; result: Outcome }) {
  // A blown fuse opens the switch, so this shows the currents at the moment it blew.
  const { main, first, second } = readJunction({ ...state.bench, closed: true })
  return (
    <>
      <p className="text-lg font-semibold">{HEADLINE[job.kind][result]}</p>
      <p className="mt-1">
        <Value q="I">{formatCurrent(first)} A</Value> + <Value q="I">{formatCurrent(second)} A</Value> ={' '}
        <Value q="I">{formatCurrent(main)} A</Value>. {HINT[job.kind][result]}
      </p>
    </>
  )
}

function Finished({ state, dispatch }: StageProps) {
  const live = readJunction(state.bench)
  return (
    <Ending
      concept="kcl"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveFork main={formatCurrent(live.main)} first={formatCurrent(live.first)} second={formatCurrent(live.second)} />}
    >
      <p>So why didn't the first coil dim? You can answer that now.</p>
      <dl className="space-y-3">
        {[
          { name: 'One coil', parts: [3] },
          { name: 'Two coils', parts: [3, 3] },
        ].map(({ name, parts }) => (
          <div key={name} className="border-b border-line pb-3">
            <dt className="font-semibold">{name}</dt>
            <dd className="text-lg">
              main = <Value q="I">{parts.map((amps) => `${formatCurrent(amps)} A`).join(' + ')}</Value>
              {parts.length > 1 && (
                <>
                  {' '}
                  = <Value q="I">6.00 A</Value>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p>
        A battery holds its voltage steady, not its current. The first coil still gets 12 V, so it still takes 3 A. The
        second takes its own 3 A, and the main wire carries both.
        {state.hunch === 'same' ? ' Your first hunch was right, and now you know why.' : ''}
      </p>
    </Ending>
  )
}
