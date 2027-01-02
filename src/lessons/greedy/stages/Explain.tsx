import type { ReactNode } from 'react'
import { PayTable } from '../../../components/till/PayTable'
import { Button } from '../../../components/ui/Button'
import { Kind } from '../../../components/ui/Note'
import { nextTrade } from '../../../engine/change/change'
import { PUZZLE } from '../../../simulations/greedy/tills'
import { CLUMSY, CLUMSY_TILL, LIMIT_REASON, TABLE_REASON, TRADE_REASON } from '../lesson'
import type { StageProps } from './StageProps'

const STEPS: { title: string; kind: string; line: string; body: ReactNode }[] = [
  {
    title: 'Swap small coins for a big one',
    kind: 'What the coins allow',
    line: '1 + 1 + 1 = 3 and 3 + 3 = 6',
    body: 'Here 3 is a whole number of 1s, and 6 is a whole number of 3s. So enough small coins can always be swapped for one bigger coin. Each swap keeps the amount and saves coins.',
  },
  {
    title: 'With no swap left, small coins stay small',
    kind: 'Counting',
    line: 'at most 3 + 1 + 1 = 5, which is less than 6',
    body: 'Three 1s would make a 3, so you hold two at most. Two 3s would make a 6, so you hold one at most. Together they can’t even reach 6.',
  },
  {
    title: 'So the biggest coin has to go in',
    kind: 'Result, a theorem for coins that divide',
    line: 'no swap left = biggest coin first',
    body: 'A payment with the fewest coins has no swap left. So if the amount is 6 or more, it must contain a 6. Take it, and the same argument holds for the rest. Try any amount.',
  },
  {
    title: 'When the coins don’t divide',
    kind: 'Limit',
    line: '3 + 3 = 6, but there is no coin of 6',
    body: (
      <>
        <p>
          Two 3s can’t be swapped for one coin here. The machine takes the 4 at once, and then it is stuck with 1s. The best next coin was not part of the best payment.
        </p>
        <p>
          Dividing makes the rule safe, but it is not the only way to be safe. Coins of 1, 2, 5 and 10 don’t all divide, and the rule still works for them. Old British
          coins did break it: 48 pence came out as 30 + 12 + 6, when two coins of 24 would do.
        </p>
      </>
    ),
  },
  {
    title: 'What always works',
    kind: 'A slower method',
    line: 'fewest = 1 + the fewest for what is left',
    body: 'Don’t guess the first coin. Try each one, and look up the best answer for what is left. Start from 1 and work upwards, and those answers are already there. Programmers call this dynamic programming.',
  },
]

export function Explain({ state: { reason, pile, shown }, dispatch }: StageProps) {
  const { title, kind, line, body } = STEPS[reason]!
  const trade = nextTrade(CLUMSY_TILL, pile)
  return (
    <>
      {reason === 0 && <p>Your rule fits every test. Now see why it has to. Take a clumsy payment and tidy it up.</p>}
      {reason > 0 && reason < LIMIT_REASON && (
        <ol className="space-y-2" aria-label="Links so far">
          {STEPS.slice(0, reason).map((earlier) => (
            <li key={earlier.title} className="border-b border-line pb-2 text-[15px] text-muted">
              {earlier.line}
            </li>
          ))}
        </ol>
      )}
      <div key={reason} className="animate-enter space-y-3 motion-reduce:animate-none">
        <div>
          <Kind>{kind}</Kind>
          <h3 className="text-xl font-semibold">{title}</h3>
        </div>
        <p className="text-lg font-medium">{line}</p>
        <div className="space-y-3">{typeof body === 'string' ? <p>{body}</p> : body}</div>
        {reason === TRADE_REASON && (
          <>
            {trade ? (
              <Button onClick={() => dispatch({ type: 'trade' })}>
                Swap {trade.count} coins of {trade.coin} for a {trade.into}
              </Button>
            ) : (
              <Button variant="quiet" onClick={() => dispatch({ type: 'mess' })}>
                Start again
              </Button>
            )}
            <p aria-live="polite">
              {trade ? (
                <>
                  Now <strong>{pile.length} coins</strong>, from {CLUMSY.length}.
                </>
              ) : (
                <>
                  <strong>{pile.length} coins, and no swap left.</strong> It is now {pile.join(' + ')}, just what the biggest coin first would pay.
                </>
              )}
            </p>
          </>
        )}
        {reason === TABLE_REASON && <PayTable till={PUZZLE} amount={shown} />}
      </div>
    </>
  )
}
