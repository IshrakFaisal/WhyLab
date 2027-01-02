import { type Dispatch, type ReactNode, useEffect } from 'react'
import { Controls } from '../../components/bench/Controls'
import { LessonShell } from '../../components/lesson/LessonShell'
import { Lamps } from '../../components/till/Lamps'
import { TillBench, type Tray } from '../../components/till/TillBench'
import { ValueSlider } from '../../components/ValueSlider'
import { fewestCoins, firstWaste, largestFirst, nextTrade, type Till } from '../../engine/change/change'
import { MACHINES, PUZZLE, PUZZLE_AMOUNT, TRIED } from '../../simulations/greedy/tills'
import { saveFinished } from '../../utils/progress'
import { APPLY, DISCOVER, EXPLAIN, EXPLORE, MEASURE, PREDICT, WONDER } from '../stages'
import { canContinue, CLUMSY, CLUMSY_TILL, droppable, type GreedyAction, type GreedyState, LAST_REASON, PLAY_TILLS, SAFE_REASON, seenOf, SHORT_REASON, sum, TABLE_REASON, TRADE_REASON } from './lesson'
import { Apply } from './stages/Apply'
import { Discover } from './stages/Discover'
import { Explain } from './stages/Explain'
import { Explore } from './stages/Explore'
import { Measure } from './stages/Measure'
import { Predict } from './stages/Predict'
import { Wonder } from './stages/Wonder'

interface Props {
  state: GreedyState
  dispatch: Dispatch<GreedyAction>
}

const PAGES = [
  { title: 'Biggest coin first', Page: Wonder, next: 'Pay it yourself' },
  { title: 'Beat the machine', Page: Explore, next: 'Make a prediction' },
  { title: 'Which one can you trust?', Page: Predict, next: 'Try all three' },
  { title: 'Catch it wasting a coin', Page: Measure, next: 'Find the rule' },
  { title: 'Write your rule', Page: Discover, next: 'See why it works' },
  { title: 'Why it works', Page: Explain, next: 'Put it to use' },
  { title: 'Put it to use', Page: Apply, next: '' },
]

const NEXT_REASON = ['Count what is left', 'Take the biggest', 'Find where it breaks', 'See what to do instead']

/** One puzzle, followed from a first hunch to a rule, its proof and its use. */
export function GreedyLesson({ state, dispatch }: Props) {
  const { stage, finished, reason } = state
  const { title, Page, next } = PAGES[stage]!

  useEffect(() => {
    if (finished) saveFinished('greedy')
  }, [finished])

  return (
    <LessonShell
      question="When does the biggest coin first use the fewest coins?"
      title={title}
      stage={stage}
      furthest={state.furthest}
      ending={finished ? { concept: 'greedy', step: state.ending } : undefined}
      ready={canContinue(state)}
      next={next}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      steps={stage === EXPLAIN ? { at: reason, last: LAST_REASON, labels: NEXT_REASON, onStep: (step) => dispatch({ type: 'reason', step }) } : undefined}
      bench={<LessonTill state={state} dispatch={dispatch} />}
    >
      <Page state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

/** The machine's payment above the shortest one. */
export function bothWays(till: Till, amount: number): Tray[] {
  const machine = largestFirst(till, amount).coins
  const best = fewestCoins(till, amount)!
  return [
    { name: 'Biggest first', coins: machine, verdict: machine.length > best.length ? 'bad' : 'good' },
    { name: 'Fewest possible', coins: best },
  ]
}

const Amount = ({ value, max, onChange }: { value: number; max: number; onChange: (amount: number) => void }) => (
  <Controls>
    <div className="mx-auto w-full max-w-md">
      <ValueSlider label="Amount to pay" unit="" unitName="" min={1} max={max} step={1} value={value} onChange={onChange} />
    </div>
  </Controls>
)

function LessonTill({ state, dispatch }: Props): ReactNode {
  const { stage, amount, paid, machine, trials, verdict, reason, pile, shown, challenge, play } = state
  if (state.finished) {
    if (state.ending === 'write') return <TillBench till={CLUMSY_TILL} amount={sum(CLUMSY)} trays={bothWays(CLUMSY_TILL, sum(CLUMSY)).slice(0, 1)} />
    if (state.ending !== 'found') return <TillBench till={PUZZLE} amount={PUZZLE_AMOUNT} trays={bothWays(PUZZLE, PUZZLE_AMOUNT)} />
    const till = PLAY_TILLS[play.till]
    return (
      <TillBench till={till} amount={play.amount} trays={bothWays(till, play.amount)} below={5}>
        <Amount value={play.amount} max={60} onChange={(value) => dispatch({ type: 'play', changes: { amount: value } })} />
      </TillBench>
    )
  }

  const onDrop = (coin: number) => dispatch({ type: 'drop', coin })
  switch (stage) {
    case WONDER:
      return <TillBench till={PUZZLE} amount={PUZZLE_AMOUNT} trays={[{ name: 'The machine', coins: largestFirst(PUZZLE, PUZZLE_AMOUNT).coins }]} />
    case EXPLORE: {
      const coins = largestFirst(PUZZLE, amount).coins
      const won = sum(paid) === amount && paid.length < coins.length
      return (
        <TillBench till={PUZZLE} amount={amount} trays={[{ name: 'The machine', coins }, { name: 'You', coins: paid, verdict: won ? 'good' : undefined }]} onDrop={onDrop} droppable={droppable(state)} below={5}>
          <Amount value={amount} max={20} onChange={(value) => dispatch({ type: 'amount', amount: value })} />
        </TillBench>
      )
    }
    case PREDICT:
      return (
        <div className="space-y-4">
          {Object.entries(MACHINES).map(([id, till]) => (
            <SmallMachine key={id} name={id} till={till} chosen={state.prediction === id} />
          ))}
        </div>
      )
    case MEASURE: {
      const { at } = trials[machine]
      return (
        <TillBench till={MACHINES[machine]} label={`Machine ${machine}`} amount={at} trays={bothWays(MACHINES[machine], at)} below={10}>
          <Lamps max={TRIED} seen={seenOf(state, machine)} at={at} />
          <Amount value={at} max={TRIED} onChange={(value) => dispatch({ type: 'try', amount: value })} />
        </TillBench>
      )
    }
    case DISCOVER: {
      const failure = verdict?.failure
      if (!failure) return <TillBench till={MACHINES.C} amount={22} trays={bothWays(MACHINES.C, 22).slice(0, state.found ? 2 : 1)} />
      return (
        <TillBench
          till={failure.till}
          amount={failure.amount}
          trays={[
            { name: 'Your rule', coins: failure.paid, verdict: 'bad' },
            { name: 'Fewest possible', coins: failure.best },
          ]}
        />
      )
    }
    case EXPLAIN:
      if (reason === TRADE_REASON) {
        const done = !nextTrade(CLUMSY_TILL, pile)
        return <TillBench till={CLUMSY_TILL} amount={sum(CLUMSY)} trays={[{ name: 'A clumsy payment', coins: CLUMSY }, { name: 'After your swaps', coins: pile, verdict: done ? 'good' : undefined }]} />
      }
      if (reason === SHORT_REASON) return <TillBench till={CLUMSY_TILL} amount={6} trays={[{ name: 'The most you can hold without a swap', coins: [3, 1, 1] }]} />
      if (reason === SAFE_REASON || reason === TABLE_REASON) {
        const till = reason === SAFE_REASON ? CLUMSY_TILL : PUZZLE
        return (
          <TillBench till={till} amount={shown} trays={bothWays(till, shown)} below={5}>
            <Amount value={shown} max={reason === SAFE_REASON ? 40 : 20} onChange={(value) => dispatch({ type: 'show', amount: value })} />
          </TillBench>
        )
      }
      return <TillBench till={PUZZLE} amount={PUZZLE_AMOUNT} trays={bothWays(PUZZLE, PUZZLE_AMOUNT)} />
    case APPLY: {
      const { current: job, result, answer } = challenge
      if (job.kind === 'pay') {
        return <TillBench till={job.till} amount={job.amount} trays={[{ name: 'You', coins: challenge.paid, verdict: result === 'solved' ? 'good' : result === 'wrong' ? 'bad' : undefined }]} onDrop={onDrop} droppable={droppable(state)} />
      }
      if (job.kind === 'break') return <TillBench till={job.till} amount={answer} trays={bothWays(job.till, answer).slice(0, result ? 2 : 1).map((tray) => (result ? tray : { ...tray, verdict: undefined }))} />
      const till = [...job.till, answer]
      const at = result === 'wrong' ? firstWaste(till)! : undefined
      return <TillBench till={till} amount={at} trays={at ? bothWays(till, at) : []} marked={answer} />
    }
  }
}

/** One of the machines in the prediction, drawn small. */
function SmallMachine({ name, till, chosen }: { name: string; till: Till; chosen: boolean }) {
  return (
    <figure className={`on-bench mx-auto flex max-w-2xl items-center gap-4 rounded-2xl border-2 bg-bench-raised px-4 py-3 sm:gap-8 sm:px-7 sm:py-5 ${chosen ? 'border-volt' : 'border-bench-line'}`}>
      <figcaption className="text-2xl font-extrabold text-chalk sm:text-4xl">
        <span className="sr-only">Machine </span>
        {name}
      </figcaption>
      <svg viewBox="0 0 300 90" className="w-full" role="img" aria-label={`Coins of ${[...till].reverse().join(', ')}`}>
        {[...till].reverse().map((coin, i) => (
          <g key={coin} transform={`translate(${50 + i * 100} 45)`} aria-hidden="true">
            <circle r={38} fill={['url(#m-brass)', 'url(#m-silver)', 'url(#m-copper)'][i]} stroke="#07171a" strokeWidth={2} />
            <circle r={31} fill="none" stroke="#07171a" strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="1.5 3.5" />
            <text y={13} textAnchor="middle" fontSize={38} className="fill-bench font-extrabold">
              {coin}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  )
}

