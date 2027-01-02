import type { ReactNode } from 'react'
import { LiveStandIn } from '../../../components/boxes/Symbols'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { CELL_VOLTAGE } from '../../../simulations/ohms-law/bench'
import { BOX_A, readNetwork, theveninOf } from '../../../simulations/thevenin/box'
import { formatQuantity, formatResistance } from '../../../utils/format'
import { type Challenge, CHALLENGES, type ForetellJob, impliedCoil, type LoadJob, type Outcome, type ReplaceJob } from '../challenges'
import { type Build, connected } from '../readings'
import type { StageProps } from './StageProps'

const volts = (value: number) => <Value q="V">{formatQuantity(value)} V</Value>
const ohms = (value: number) => <Value q="R">{formatResistance(value)} Ω</Value>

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
      {job.kind === 'foretell' && (
        <>
          <ValueSlider
            label={`Voltage with the ${job.load} Ω load`}
            unit="V"
            unitName="volts"
            min={0}
            max={12}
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
          (job.kind === 'foretell' ? (
            <ForetellFeedback job={job} guess={guess} solved={solved} />
          ) : job.kind === 'replace' ? (
            <ReplaceFeedback job={job} build={state.build} result={result} />
          ) : (
            <LoadFeedback job={job} load={state.bench.load} result={result} />
          ))}
      </Note>
      <div className="flex flex-wrap gap-2">
        {solved && (
          <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>
        )}
        {result && !solved && job.kind !== 'foretell' && <Button onClick={() => dispatch({ type: 'retry' })}>Try again</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new numbers
        </Button>
      </div>
    </>
  )
}

function Brief({ job }: { job: Challenge }) {
  let title: string
  let text: ReactNode
  switch (job.kind) {
    case 'foretell':
      title = 'Predict a sealed supply'
      text = (
        <>
          You can’t open this supply. It reads {volts(job.open)} with nothing connected, and {volts(job.tested.voltage)} with
          a {ohms(job.tested.load)} load. What will it read with a {ohms(job.load)} load?
        </>
      )
      break
    case 'replace':
      title = 'Replace an old box'
      text = (
        <>
          The top box is no longer made. Build a replacement below it from one battery and one coil that behaves the same
          with every load. Work it out first. Then close a switch to test your answer and bring the meters to life.
        </>
      )
      break
    case 'load':
      title = 'Feed a sensor'
      text = (
        <>
          A sensor needs {volts(job.target)}, and this box must supply it. Set the load so the terminals give exactly that.
          Find the box’s stand-in first, then close the switch to test your answer.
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

function ForetellFeedback({ job, guess, solved }: { job: ForetellJob; guess: number; solved: boolean }) {
  if (solved) {
    return (
      <>
        <p className="text-lg font-semibold">The supply agrees.</p>
        <p className="mt-1">
          It acts like a {volts(job.open)} battery with a {ohms(job.hidden.coil)} coil. Two readings told you everything.
        </p>
      </>
    )
  }
  const coil = impliedCoil(job.open, job.load, guess)
  return (
    <>
      <p className="text-lg font-semibold">That doesn’t fit the first two readings.</p>
      <p className="mt-1">
        {coil === null ? (
          <>Your answer leaves no voltage for the hidden coil, yet current flows through it.</>
        ) : (
          <>Your answer would need a hidden coil of {ohms(coil)}.</>
        )}{' '}
        What does the {ohms(job.tested.load)} reading say? It gives you the current, and the voltage that went missing.
      </p>
    </>
  )
}

function ReplaceFeedback({ job: { box }, build, result }: { job: ReplaceJob; build: Build; result: Outcome }) {
  if (result === 'solved') {
    return (
      <>
        <p className="text-lg font-semibold">A perfect replacement.</p>
        <p className="mt-1">Nothing connected to these terminals could tell the two apart.</p>
      </>
    )
  }
  if (result === 'wrong-battery') {
    return (
      <>
        <p className="text-lg font-semibold">Wrong battery.</p>
        <p className="mt-1">
          Yours gives {volts(build.cells * CELL_VOLTAGE)} with nothing connected. In the top box, the terminals then sit
          across the {ohms(box.shunt)} coil. What is its share of the battery’s {volts(box.cells * CELL_VOLTAGE)}?
        </p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">Right battery, wrong coil.</p>
      <p className="mt-1">
        {build.coil === box.series + box.shunt ? 'You added the two coils. ' : ''}
        Picture the top battery swapped for plain wire, and look in from the terminals. The {ohms(box.series)} and{' '}
        {ohms(box.shunt)} coils sit side by side.
      </p>
    </>
  )
}

function LoadFeedback({ job, load, result }: { job: LoadJob; load: number; result: Outcome }) {
  const solved = result === 'solved'
  return (
    <>
      <p className="text-lg font-semibold">{solved ? 'Exactly what the sensor needs.' : result === 'too-high' ? 'Too much for the sensor.' : 'Not enough for the sensor.'}</p>
      <p className="mt-1">
        A {ohms(load)} load gets {volts(readNetwork(job.box, load).voltage)}.
        {!solved && ' Turn the box into one battery and one coil. That coil takes whatever the sensor doesn’t, which gives you the current.'}
      </p>
    </>
  )
}

function Finished({ state, dispatch }: StageProps) {
  const live = readNetwork(BOX_A, connected(state.bench))
  const { source, watts } = readNetwork(BOX_A, null)
  return (
    <Ending
      concept="thevenin"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveStandIn standIn={theveninOf(BOX_A)} voltage={live.voltage} current={live.current} />}
    >
      <p>So can you tell the two boxes apart? Never from their terminals. But unplug both, wait a while, and touch them.</p>
      <ul className="space-y-3">
        <li className="border-b border-line pb-3">
          <strong>Box A is warm.</strong> <Value q="I">{formatQuantity(source)} A</Value> still goes round inside it, and
          its coils give off {formatQuantity(watts)} watts of heat.
        </li>
        <li className="border-b border-line pb-3">
          <strong>Box B is cold.</strong> You built a copy of it, now on the bench. Its only path runs through the
          terminals, so with nothing connected nothing flows.
        </li>
      </ul>
      <p>
        {state.hunch === 'same' ? 'Your first hunch was right, and now you know how far it goes. ' : ''}A stand-in copies
        what a box does to the outside world. It says nothing about what goes on inside.
      </p>
    </Ending>
  )
}
