import type { ReactNode } from 'react'
import { LONG_COIL, SHORT_COIL } from '../../../components/bench/TwoCoils'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { LiveLaw, Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { CELL_VOLTAGE, readBench } from '../../../simulations/ohms-law/bench'
import { formatCurrent, formatQuantity, formatResistance } from '../../../utils/format'
import type { Challenge, ChallengeResult } from '../challenges'
import { CHALLENGES } from '../lesson'
import type { StageProps } from './StageProps'

export function Apply({ state, dispatch }: StageProps) {
  const { challenge, bench, finished } = state
  if (finished) return <Finished state={state} dispatch={dispatch} />

  const { index, current: task, result } = challenge
  const volts = bench.cells * CELL_VOLTAGE
  return (
    <>
      <div key={`${index}-${challenge.seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief task={task} />
        <p>Work it out first, set the bench, then close the switch to test your answer.</p>
      </div>
      <Note>
        {result && (
          <>
            <p className="text-lg font-semibold">{headline(task, result.outcome)}</p>
            <p className="mt-1">
              <Value q="V">{volts.toFixed(1)} V</Value> ÷ <Value q="R">{bench.length} Ω</Value> ={' '}
              <Value q="I">{formatCurrent(result.current)} A</Value>
              {result.outcome !== 'solved' && <>. {hint(task, result.outcome)}</>}
            </p>
          </>
        )}
      </Note>
      <div className="flex flex-wrap gap-2">
        {result?.outcome === 'solved' && (
          <Button onClick={() => dispatch({ type: 'nextChallenge' })}>
            {index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}
          </Button>
        )}
        {result && result.outcome !== 'solved' && <Button onClick={() => dispatch({ type: 'retry' })}>Try again</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new numbers
        </Button>
      </div>
    </>
  )
}

function Brief({ task: { kind, target, start } }: { task: Challenge }) {
  const amps = <Value q="I">{formatQuantity(target)} A</Value>
  const volts = <Value q="V">{(start.cells * CELL_VOLTAGE).toFixed(1)} V</Value>
  const briefs: Record<Challenge['kind'], { title: string; text: ReactNode }> = {
    coil: {
      title: 'Set a seedling heater',
      text: (
        <>
          A heater runs from a {volts} battery and needs {amps}. How much coil should carry the current?
        </>
      ),
    },
    cells: {
      title: 'Choose the battery',
      text: (
        <>
          This heater's coil is fixed at <Value q="R">{start.length} Ω</Value> and needs {amps}. How many 1.5 V cells
          does it take?
        </>
      ),
    },
    fuse: {
      title: 'Stay under the fuse',
      text: (
        <>
          Get the brightest glow you can from {volts} without going over a {amps} fuse. What is the shortest safe coil?
        </>
      ),
    },
  }
  return (
    <>
      <h3 className="text-xl font-semibold">{briefs[kind].title}</h3>
      <p>{briefs[kind].text}</p>
    </>
  )
}

function headline({ kind, target }: Challenge, outcome: ChallengeResult): string {
  const goal = `${formatQuantity(target)} A`
  switch (outcome) {
    case 'solved':
      return kind === 'fuse' ? 'As bright as it can safely get.' : `Exactly ${goal}.`
    case 'blown':
      return `The fuse blew. That is over ${goal}.`
    case 'too-high':
      return `Too much current. You need ${goal}.`
    case 'too-low':
      return kind === 'fuse' ? 'Safe, but it could glow brighter.' : `Too little current. You need ${goal}.`
  }
}

function hint({ kind }: Challenge, outcome: ChallengeResult): string {
  if (kind === 'cells') return 'Multiply the current you need by the resistance to get the voltage.'
  return outcome === 'too-low'
    ? 'Less resistance lets more current through. Divide the voltage by the current you need.'
    : 'More resistance brings it down. Divide the voltage by the current you need.'
}

function Finished({ state, dispatch }: StageProps) {
  const live = readBench(state.bench)
  return (
    <Ending
      concept="ohms-law"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveLaw voltage={live.voltage.toFixed(1)} current={formatCurrent(live.current)} resistance={formatResistance(live.resistance)} />}
    >
      <p>So why did only the short coil glow? You can answer that now.</p>
      <dl className="space-y-3">
        {[
          { name: 'Short coil', ohms: SHORT_COIL },
          { name: 'Long coil', ohms: LONG_COIL },
        ].map(({ name, ohms }) => (
          <div key={name} className="border-b border-line pb-3">
            <dt className="font-semibold">{name}</dt>
            <dd className="text-lg">
              <Value q="V">12 V</Value> ÷ <Value q="R">{ohms} Ω</Value> = <Value q="I">{formatCurrent(12 / ohms)} A</Value>
            </dd>
          </div>
        ))}
      </dl>
      <p>
        The same 12 V spread over more wire gives each electron a weaker push, so less charge flows and the wire stays
        cool.
        {state.hunch === 'short' ? ' Your first hunch was right, and now you know why.' : ''}
      </p>
    </Ending>
  )
}
