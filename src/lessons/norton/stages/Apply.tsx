import type { ReactNode } from 'react'
import { LiveSteady } from '../../../components/boxes/Symbols'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { nortonOf, readSteady, SOURCE, type Steady } from '../../../simulations/norton/box'
import { CELL_VOLTAGE } from '../../../simulations/ohms-law/bench'
import { BOX_A, readNetwork, readStandIn, theveninOf } from '../../../simulations/thevenin/box'
import { formatCurrent, formatQuantity, formatResistance } from '../../../utils/format'
import { type Challenge, CHALLENGES, type FuseJob, type Outcome, type ReplaceJob, type ShareJob } from '../challenges'
import { connected } from '../../thevenin/readings'
import { WIRE } from '../lesson'
import type { StageProps } from './StageProps'

const volts = (value: number) => <Value q="V">{formatQuantity(value)} V</Value>
const amps = (value: number) => <Value q="I">{formatQuantity(value)} A</Value>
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
      {job.kind === 'fuse' && (
        <>
          <ValueSlider
            label="Current through plain wire"
            unit="A"
            unitName="amperes"
            min={SOURCE.min}
            max={SOURCE.max}
            step={SOURCE.step}
            value={guess}
            onChange={(value) => dispatch({ type: 'guess', amps: value })}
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
          (job.kind === 'fuse' ? (
            <FuseFeedback job={job} guess={guess} solved={solved} />
          ) : job.kind === 'replace' ? (
            <ReplaceFeedback job={job} build={state.build} result={result} />
          ) : (
            <ShareFeedback job={job} load={state.bench.load} result={result} />
          ))}
      </Note>
      <div className="flex flex-wrap gap-2">
        {solved && (
          <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>
        )}
        {result && !solved && job.kind !== 'fuse' && <Button onClick={() => dispatch({ type: 'retry' })}>Try again</Button>}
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
    case 'fuse':
      title = 'Plan for a short circuit'
      text = (
        <>
          Before choosing a fuse for this sealed supply, you need its worst case: the current if a wire ever joins its
          terminals. It reads {volts(job.open)} with nothing connected, and {volts(job.tested.voltage)} with a{' '}
          {ohms(job.tested.load)} load.
        </>
      )
      break
    case 'replace':
      title = 'Swap the battery for a steady source'
      text = (
        <>
          Build a box below that behaves like the top one with every load, using a steady source and one coil. Work it out
          first. Then close a switch to test your answer and bring the meters to life.
        </>
      )
      break
    case 'share':
      title = 'Share out the current'
      text = (
        <>
          This driver pushes a steady {amps(job.box.amps)}, and part of it always goes through its own {ohms(job.box.coil)}{' '}
          coil. A heater must carry exactly {amps(job.target)}. Set the load to the right heater, then close the switch to
          test your answer.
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

function FuseFeedback({ job: { hidden, open, tested }, guess, solved }: { job: FuseJob; guess: number; solved: boolean }) {
  if (solved) {
    return (
      <>
        <p className="text-lg font-semibold">The supply agrees.</p>
        <p className="mt-1">
          Its hidden coil is {ohms(hidden.coil)}, and {volts(open)} ÷ {ohms(hidden.coil)} = {amps(guess)}. You found the
          worst case without ever causing it.
        </p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">That doesn’t fit the two readings.</p>
      <p className="mt-1">
        {guess === tested.current ? (
          <>That is the current through the {ohms(tested.load)} load. Plain wire lets more through.</>
        ) : (
          <>Your answer would need a hidden coil of {ohms(open / guess)}.</>
        )}{' '}
        How much voltage went missing in the {ohms(tested.load)} reading, and at what current? That gives you the hidden coil.
      </p>
    </>
  )
}

function ReplaceFeedback({ job: { box }, build, result }: { job: ReplaceJob; build: Steady; result: Outcome }) {
  if (result === 'solved') {
    return (
      <>
        <p className="text-lg font-semibold">A perfect replacement.</p>
        <p className="mt-1">Nothing connected to these terminals could tell the two apart.</p>
      </>
    )
  }
  if (result === 'wrong-source') {
    const unplugged = Math.abs(build.amps - readNetwork(box, null).source) < 1e-6
    return (
      <>
        <p className="text-lg font-semibold">Wrong source.</p>
        <p className="mt-1">
          {unplugged ? <>{amps(build.amps)} is what flows in the top box with nothing connected. </> : <>Yours gives plain wire {amps(build.amps)}. </>}
          Picture plain wire across the top box’s terminals. Which coil does it put out of action, and what current can{' '}
          {volts(box.cells * CELL_VOLTAGE)} push through the other?
        </p>
      </>
    )
  }
  return (
    <>
      <p className="text-lg font-semibold">Right source, wrong coil.</p>
      <p className="mt-1">
        {build.coil === box.series + box.shunt ? 'You added the two coils. ' : ''}
        Picture the top battery swapped for plain wire, and look in from the terminals. The {ohms(box.series)} and{' '}
        {ohms(box.shunt)} coils sit side by side.
      </p>
    </>
  )
}

function ShareFeedback({ job: { box, target }, load, result }: { job: ShareJob; load: number; result: Outcome }) {
  const solved = result === 'solved'
  const rest = box.amps - target
  return (
    <>
      <p className="text-lg font-semibold">{solved ? 'Exactly what the heater needs.' : result === 'too-high' ? 'Too much for the heater.' : 'Not enough for the heater.'}</p>
      <p className="mt-1">
        {load === WIRE ? <>Plain wire carries all {amps(box.amps)}.</> : <>A {ohms(load)} heater carries <Value q="I">{formatCurrent(readSteady(box, load).current)} A</Value>.</>}{' '}
        {solved ? (
          <>
            The other {amps(rest)} goes through the driver’s own coil, and both have {volts(rest * box.coil)} across them.
          </>
        ) : (
          <>
            The driver’s own coil should take the other {amps(rest)}. What voltage does that need? The heater gets the same
            voltage.
          </>
        )}
      </p>
    </>
  )
}

const HEATED = [
  { name: 'Box A', heat: (load: number | null) => readNetwork(BOX_A, load).watts },
  { name: 'Box B', heat: (load: number | null) => readStandIn(theveninOf(BOX_A), load).watts },
  { name: 'Your box', heat: (load: number | null) => readSteady(nortonOf(BOX_A), load).watts },
]

function Finished({ state, dispatch }: StageProps) {
  const live = readNetwork(BOX_A, connected(state.bench))
  const head = 'py-1.5 text-right font-semibold'
  return (
    <Ending
      concept="norton"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveSteady steady={nortonOf(BOX_A)} voltage={live.voltage} current={live.current} />}
    >
      <p>
        The wire carried 3 A because it took one coil out of the circuit. {state.hunch === 'more' && 'You guessed it at the start, and now you know why. '}From
        their terminals, these three boxes are the same box. Inside, they couldn’t be more different. Here is the heat each
        one makes:
      </p>
      <table className="w-full text-left text-[15px]">
        <caption className="sr-only">Heat given off inside each box</caption>
        <thead>
          <tr className="border-b border-muted text-sm text-muted">
            <th scope="col" className="py-1.5 font-semibold">
              Inside
            </th>
            <th scope="col" className={head}>
              Unplugged
            </th>
            <th scope="col" className={head}>
              Plain wire
            </th>
          </tr>
        </thead>
        <tbody>
          {HEATED.map(({ name, heat }) => (
            <tr key={name} className="border-b border-line">
              <th scope="row" className="py-1.5 font-medium">
                {name}
              </th>
              <td className="py-1.5 text-right font-mono">{formatQuantity(Number(heat(null).toFixed(6)))} W</td>
              <td className="py-1.5 text-right font-mono">{formatQuantity(Number(heat(WIRE).toFixed(6)))} W</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Unplugged, your box is the hottest of the three. Shorted, it is the only one that stays cold. Close a switch to see
        why. A stand-in copies what a box does to the outside world, never what goes on inside.
      </p>
    </Ending>
  )
}
