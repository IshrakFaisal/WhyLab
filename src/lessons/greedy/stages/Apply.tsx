import type { ReactNode } from 'react'
import { Ending } from '../../../components/ending/Ending'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { fewestCoins, firstWaste, largestFirst, nests } from '../../../engine/change/change'
import { type Challenge, CHALLENGES, MAX_ANSWER } from '../challenges'
import { type GreedyState, type Hunch, PLAY_TILLS, type PlayTill } from '../lesson'
import { TrayButtons } from './Explore'
import type { StageProps } from './StageProps'

export function Apply({ state, dispatch }: StageProps) {
  if (state.finished) return <Finished state={state} dispatch={dispatch} />
  const { index, seed, current: job, answer, result, paid } = state.challenge
  const solved = result === 'solved'
  return (
    <>
      <div key={`${index}-${seed}`} className="animate-enter space-y-3 motion-reduce:animate-none">
        <p className="text-sm font-semibold text-muted">
          Job {index + 1} of {CHALLENGES.length}
        </p>
        <Brief job={job} />
      </div>
      {job.kind === 'pay' ? (
        !solved && <TrayButtons empty={paid.length === 0} onBack={() => dispatch({ type: 'takeBack' })} onEmpty={() => dispatch({ type: 'empty' })} />
      ) : (
        <>
          <ValueSlider
            label={job.kind === 'break' ? 'Amount to pay' : 'Your new coin'}
            unit=""
            unitName=""
            min={job.kind === 'break' ? 1 : job.till[1]! + 1}
            max={MAX_ANSWER}
            step={1}
            value={answer}
            onChange={(value) => dispatch({ type: 'answer', value })}
            disabled={solved}
          />
          {!solved && <Button onClick={() => dispatch({ type: 'check' })}>{job.kind === 'break' ? 'Try this amount' : 'Mint it'}</Button>}
        </>
      )}
      <Note>
        <Feedback challenge={state.challenge} />
      </Note>
      <div className="flex flex-wrap gap-2">
        {solved && <Button onClick={() => dispatch({ type: 'nextChallenge' })}>{index + 1 < CHALLENGES.length ? 'Next job' : 'Finish the lesson'}</Button>}
        <Button variant="quiet" onClick={() => dispatch({ type: 'newNumbers' })}>
          Same job, new coins
        </Button>
      </div>
    </>
  )
}

const list = (coins: readonly number[]) => `${coins.slice(0, -1).join(', ')} and ${coins.at(-1)}`

function Brief({ job }: { job: Challenge }) {
  const [title, text] = {
    pay: ['Pay with the fewest coins', 'Every coin here divides the next. Pay the amount with as few coins as you can.'],
    break: ['Break a machine', `A new machine has coins of ${list(job.till)}, and takes the biggest first. Find an amount where it wastes a coin.`],
    mint: ['Mint a coin', `A country has coins of ${list(job.till)}. Choose a third, bigger coin, so that the biggest coin first never wastes one.`],
  }[job.kind] as [string, string]
  return (
    <>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p>{text}</p>
    </>
  )
}

function Feedback({ challenge: { current: job, answer, paid, result } }: { challenge: GreedyState['challenge'] }): ReactNode {
  if (!result) return null
  if (job.kind === 'pay') {
    return result === 'solved' ? (
      <p>
        <strong>Paid with {paid.length} coins.</strong> Nothing beats that, because no small coins are left to swap.
      </p>
    ) : (
      <p>
        <strong>Paid, but with {paid.length} coins.</strong> Some small coins add up to a bigger one. Take them back and use the bigger coin.
      </p>
    )
  }
  if (job.kind === 'break') {
    const machine = largestFirst(job.till, answer).coins
    const best = fewestCoins(job.till, answer)!
    return result === 'solved' ? (
      <p>
        <strong>Caught.</strong> For {answer} it pays {machine.join(' + ')}. That is {machine.length} coins, but {best.join(' + ')} needs only {best.length}.
      </p>
    ) : (
      <p>
        <strong>No waste at {answer}.</strong> {machine.length === 1 ? 'One coin does it' : `${machine.length} coins is the fewest possible`}. Try an amount that several middle coins make exactly.
      </p>
    )
  }
  const till = [...job.till, answer]
  const waste = firstWaste(till)
  if (result === 'solved') {
    return nests(till) ? (
      <p>
        <strong>Safe for every amount.</strong> {answer} is {answer / job.till[1]!} × {job.till[1]}, so small coins can always be swapped for it.
      </p>
    ) : (
      <p>
        <strong>Safe for every amount.</strong> But {job.till[1]} doesn’t divide {answer}, so our proof says nothing here. This till was checked on every amount up to {answer + job.till[1]!}, and a theorem by
        Kozen and Zaks says that is far enough.
      </p>
    )
  }
  const best = fewestCoins(till, waste!)!
  return (
    <p>
      <strong>It wastes a coin on {waste}.</strong> The machine pays {largestFirst(till, waste!).coins.join(' + ')}, but {best.join(' + ')} is shorter.
    </p>
  )
}

const TILLS: { value: PlayTill; label: string }[] = [
  { value: 'puzzle', label: '1, 3, 4' },
  { value: 'nested', label: '1, 3, 6' },
  { value: 'everyday', label: '1, 2, 5, 10' },
  { value: 'british', label: 'Old British' },
]

function Live({ till, amount }: GreedyState['play']) {
  const coins = PLAY_TILLS[till]
  const machine = largestFirst(coins, amount).coins.length
  const best = fewestCoins(coins, amount)!.length
  return (
    <p className="text-center text-xl font-bold" aria-live="polite">
      {amount}: {machine} {machine === 1 ? 'coin' : 'coins'}, {machine === best ? 'the fewest possible' : `where ${best} would do`}
    </p>
  )
}

const LOOKING_BACK: Record<Hunch, string> = {
  always: 'You expected it to work everywhere. Now you know what it needs.',
  sometimes: 'You were right to be careful, though 6 already broke it.',
  never: 'You doubted it from the start, and 6 was enough to show why.',
}

function Finished({ state, dispatch }: StageProps) {
  return (
    <Ending
      concept="greedy"
      step={state.ending}
      onStep={(step) => dispatch({ type: 'ending', step })}
      onRestart={() => dispatch({ type: 'restart' })}
      live={
        <div className="space-y-4">
          <Live {...state.play} />
          <Choices legend="Coins" hideLegend layout="grid grid-cols-2 gap-2 text-bench" options={TILLS} value={state.play.till} onChange={(till) => dispatch({ type: 'play', changes: { till } })} />
        </div>
      }
    >
      <p>So is the biggest coin first the way to use the fewest coins? It depends on the coins.</p>
      <dl className="space-y-3">
        {[
          { name: 'Coins of 1, 3 and 4', figure: 'No: 6 takes 3, not 2' },
          { name: 'Coins of 1, 3 and 6', figure: 'Yes, for every amount' },
        ].map(({ name, figure }) => (
          <div key={name} className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
            <dt>{name}</dt>
            <dd className="text-right text-lg font-bold">{figure}</dd>
          </div>
        ))}
      </dl>
      <p>
        When each coin divides the next, small coins can always be swapped for a bigger one. That is why the rule is safe there.{' '}
        {state.hunch && LOOKING_BACK[state.hunch]}
      </p>
    </Ending>
  )
}
