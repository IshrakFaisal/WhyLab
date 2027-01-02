import type { ReactNode } from 'react'
import { Ending } from '../../../components/ending/Ending'
import { LiveTotal } from '../../../components/track/Symbols'
import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { collide } from '../../../engine/mechanics/collision'
import { OPENING } from '../../../simulations/momentum/crashes'
import { formatReading } from '../../../utils/format'
import { type Challenge, CHALLENGES } from '../challenges'
import type { MomentumState } from '../lesson'
import type { StageProps } from './StageProps'

const ANSWER = {
  pair: { label: 'Speed of the pair', unit: 'm/s', unitName: 'metres per second', max: 3, button: 'Check my answer' },
  mystery: { label: 'Hidden mass', unit: 'kg', unitName: 'kilograms', max: 4, button: 'Check my answer' },
  stop: { label: 'Cart 2 speed, to the left', unit: 'm/s', unitName: 'metres per second', max: 3, button: 'Launch the carts' },
}

export function Apply({ state, dispatch }: StageProps) {
  if (state.finished) return <Finished state={state} dispatch={dispatch} />
  const { index, seed, current: job, answer, result } = state.challenge
  const solved = result === 'solved'
  const moving = state.phase === 'moving'
  const { button, ...dial } = ANSWER[job.kind]
  return (
    <>
      <div key={`${index}-${seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief job={job} />
      </div>
      <ValueSlider {...dial} min={0} step={0.5} value={answer} onChange={(value) => dispatch({ type: 'answer', value })} disabled={solved || moving} />
      {!(solved && !moving) && (
        <Button disabled={answer === 0 || moving || result !== null} onClick={() => dispatch({ type: 'check' })}>
          {moving ? 'Running…' : button}
        </Button>
      )}
      <Note>{result && !moving && <Feedback challenge={state.challenge} />}</Note>
      <div className="flex flex-wrap gap-2">
        {solved && !moving && <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>}
        <Button variant="quiet" disabled={moving} onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new numbers
        </Button>
      </div>
    </>
  )
}

function Brief({ job: { kind, crash } }: { job: Challenge }) {
  const [m1, m2, v1, v2] = [crash.m1, crash.m2, crash.v1, Math.abs(crash.v2)].map(formatReading)
  const briefs: Record<Challenge['kind'], { title: string; text: string }> = {
    pair: { title: 'Head on, with putty', text: `${m1} kg rolls right at ${v1} m/s. ${m2} kg rolls left at ${v2} m/s. They stick. How fast does the pair go, and can you tell before they meet?` },
    mystery: {
      title: 'Weigh a cart without scales',
      text: `The parked cart’s mass is hidden. You roll ${m1} kg into it at ${v1} m/s. They stick, and the pair leaves at ${formatReading(collide(crash).v1)} m/s. What is the hidden mass?`,
    },
    stop: { title: 'Stop a runaway', text: `${m1} kg is rolling right at ${v1} m/s. You can send ${m2} kg at it from the other side, with putty. How fast should it come, so that both stop dead?` },
  }
  const { title, text } = briefs[kind]
  return (
    <>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p>{text}</p>
    </>
  )
}

function Feedback({ challenge: { current: job, answer, result } }: { challenge: MomentumState['challenge'] }): ReactNode {
  const { kind, crash } = job
  const [m1, m2, v1] = [crash.m1, crash.m2, crash.v1]
  const f = formatReading
  const total = m1 * v1 + m2 * crash.v2
  if (result === 'solved') {
    if (kind === 'pair')
      return (
        <p>
          <strong>Right.</strong> {f(m1)} × {f(v1)} − {f(m2)} × {f(-crash.v2)} = {f(total)} kg·m/s. Shared by {f(m1 + m2)} kg, that is {f(answer)} m/s.
        </p>
      )
    if (kind === 'mystery')
      return (
        <p>
          <strong>Right.</strong> The total is {f(m1 * v1)} kg·m/s. At {f(total / (m1 + m2))} m/s, that takes {f(m1 + m2)} kg. Cart 1 is {f(m1)} kg of it, so {f(m2)} kg was hidden.
        </p>
      )
    return (
      <p>
        <strong>Both stopped dead.</strong> {f(m1)} × {f(v1)} = {f(m2)} × {f(answer)}. Equal and opposite, so the total was 0 all along.
      </p>
    )
  }
  const high = result === 'too-high'
  if (kind === 'pair')
    return (
      <p>
        <strong>Too {high ? 'high' : 'low'}.</strong> Add up mass times velocity for both carts first. Cart 2 moves left, so its part is negative. Then share the total over both masses.
      </p>
    )
  if (kind === 'mystery')
    return (
      <p>
        <strong>Too {high ? 'heavy' : 'light'}.</strong> With {f(answer)} kg, the pair would have left at {f((m1 * v1) / (m1 + answer))} m/s, not {f(total / (m1 + m2))} m/s.
      </p>
    )
  return (
    <p>
      <strong>Too {high ? 'fast' : 'slow'}.</strong> The pair rolled {high ? 'left' : 'right'}. Cart 1 brought {f(m1 * v1)} kg·m/s, and cart 2 brought {f(m2 * answer)} the other way.
    </p>
  )
}

function Finished({ state, dispatch }: StageProps) {
  const spring = collide({ ...OPENING, e: 1 })
  const putty = collide(OPENING)
  return (
    <Ending
      concept="momentum"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={<LiveTotal crash={state.crash} after={collide(state.crash)} />}
    >
      <p>One crash with putty, one with a spring. What was the same in both?</p>
      <dl className="space-y-3">
        {[
          { name: 'Putty: both carts roll', figure: `1 × ${formatReading(putty.v1)} + 1 × ${formatReading(putty.v2)} = 2` },
          { name: 'Spring: only cart 2 rolls', figure: `1 × ${formatReading(spring.v1)} + 1 × ${formatReading(spring.v2)} = 2` },
        ].map(({ name, figure }) => (
          <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line pb-3">
            <dt>{name}</dt>
            <dd className="font-mono text-lg font-bold">{figure}</dd>
          </div>
        ))}
      </dl>
      <p>
        Cart 1 brought 2 kg·m/s, and 2 kg·m/s is what left. The bumper only decides how the carts share it.
        {state.hunch === 'same' ? ' You expected the pair to keep its speed. The speed was halved, but the total was not.' : ''}
      </p>
      <p>Rockets use the same idea. They throw gas backwards, and gain the same momentum forwards.</p>
    </Ending>
  )
}
