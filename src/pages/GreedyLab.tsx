import { useState } from 'react'
import { Controls } from '../components/bench/Controls'
import { TillBench } from '../components/till/TillBench'
import { Button } from '../components/ui/Button'
import { LabLayout } from '../components/ui/LabLayout'
import { ValueSlider } from '../components/ValueSlider'
import { firstWaste, nests, type Till } from '../engine/change/change'
import { bothWays } from '../lessons/greedy/GreedyLesson'
import { countsOf, EVERYDAY, generateChange, OLD_BRITISH, PUZZLE, PUZZLE_AMOUNT } from '../simulations/greedy/tills'
import { knowsLawOf } from '../utils/progress'

const MAX_COIN = 30
const MAX_COINS = 6
const MAX_AMOUNT = 60

/** Any set of coins with a 1, and any amount. Says whether the biggest coin first can be trusted with them. */
export function GreedyLab() {
  const [till, setTill] = useState<Till>(PUZZLE)
  const [amount, setAmount] = useState(PUZZLE_AMOUNT)
  const [coin, setCoin] = useState(6)
  const [seed, setSeed] = useState(0)
  const [knows] = useState(() => knowsLawOf('greedy'))

  const waste = firstWaste(till)
  const wasted = countsOf(till, MAX_AMOUNT).filter(({ machine, fewest }) => machine > fewest)
  const open = (next: Till, pay?: number) => {
    setTill(next)
    setAmount(pay ?? firstWaste(next) ?? amount)
  }

  return (
    <LabLayout
      bench={
        <TillBench till={till} amount={amount} trays={bothWays(till, amount)} below={5}>
          <Controls>
            <div className="mx-auto w-full max-w-md">
              <ValueSlider label="Amount to pay" unit="" unitName="" min={1} max={MAX_AMOUNT} step={1} value={amount} onChange={setAmount} />
            </div>
          </Controls>
        </TillBench>
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Choose the coins and the amount. The top tray is paid by the biggest coin first{knows ? ', the greedy algorithm' : ''}.</p>
        </div>

        <div aria-live="polite">
          {waste === null ? (
            <p className="rounded-lg bg-petrol/10 px-4 py-3">
              <strong>These coins never waste one.</strong>{' '}
              {nests(till) ? 'Each coin divides the next, so small coins can always be swapped for a bigger one.' : 'They don’t all divide, but every amount that could fail was checked.'}
            </p>
          ) : (
            <p className="rounded-lg bg-fails-soft px-4 py-3">
              <strong>These coins can waste one.</strong> The first time is at {waste}. Up to {MAX_AMOUNT}, it happens on {wasted.length} {wasted.length === 1 ? 'amount' : 'amounts'}
              {wasted.length > 0 && `: ${wasted.slice(0, 8).map((w) => w.amount).join(', ')}${wasted.length > 8 ? '…' : ''}`}.
            </p>
          )}
          {waste !== null && (
            <Button variant="quiet" className="mt-3" disabled={amount === waste} onClick={() => setAmount(waste)}>
              Show me {waste}
            </Button>
          )}
        </div>

        <section aria-label="Coins" className="space-y-3">
          <h2 className="text-xl font-semibold">Coins</h2>
          <ul className="flex flex-wrap gap-2">
            {till.map((value) => (
              <li key={value}>
                {value === 1 ? (
                  <span className="flex min-h-11 items-center rounded-lg border border-line px-4 font-bold text-muted">1, always there</span>
                ) : (
                  <Button variant="quiet" aria-label={`Remove the ${value}`} disabled={till.length === 2} onClick={() => setTill(till.filter((c) => c !== value))}>
                    {value} <span aria-hidden="true">×</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <ValueSlider label="New coin" unit="" unitName="" min={2} max={MAX_COIN} step={1} value={coin} onChange={setCoin} />
          <Button disabled={till.includes(coin) || till.length === MAX_COINS} onClick={() => setTill([...till, coin].sort((a, b) => a - b))}>
            {till.includes(coin) ? `There is a ${coin} already` : till.length === MAX_COINS ? 'The machine is full' : `Add a ${coin}`}
          </Button>
        </section>

        <section aria-label="Sets of coins" className="space-y-2">
          <h2 className="text-xl font-semibold">Ready-made sets</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="quiet" onClick={() => open(PUZZLE)}>
              1, 3, 4
            </Button>
            <Button variant="quiet" onClick={() => open(EVERYDAY, 18)}>
              Everyday coins
            </Button>
            <Button variant="quiet" onClick={() => open(OLD_BRITISH)}>
              Old British pence
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                open(generateChange(seed).till)
                setSeed(seed + 1)
              }}
            >
              Random coins
            </Button>
          </div>
        </section>

        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this machine assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>It never runs out of any coin.</li>
            <li>There is always a 1, so every amount can be paid exactly.</li>
            <li>“Fewest possible” comes from a slower method, which builds the best answer for every smaller amount first.</li>
            <li>If the biggest coin first ever wastes a coin, it does so below the two biggest coins added together. Kozen and Zaks proved that, so the lab only has to look that far.</li>
          </ul>
        </details>
        <p>
          Think you have a rule?{' '}
          <a href="#/greedy/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
