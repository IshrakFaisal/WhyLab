import { Blank } from '../../../components/ui/Blank'
import { Button } from '../../../components/ui/Button'
import { Kind, Note } from '../../../components/ui/Note'
import { type Failure, testsOf } from '../../../simulations/greedy/tills'
import type { StageProps } from './StageProps'

const METHODS = [
  { value: 'largest', label: 'largest coin that fits' },
  { value: 'smallest', label: 'smallest coin' },
] as const
const SCOPES = [
  { value: 'any', label: 'for any set of coins' },
  { value: 'double', label: 'if each coin at least doubles' },
  { value: 'nested', label: 'if each coin divides the next' },
] as const

const count = (tests: number) => tests.toLocaleString('en-US')

export function Discover({ state, dispatch }: StageProps) {
  const { rule, verdict, found } = state
  if (found) return <Found />
  return (
    <>
      <p>Turn what you saw into a rule. Every till in the tests has a 1, so any amount can be paid. “At least doubles” means at least twice the coin before it.</p>
      <div className="space-y-3 rounded-lg border border-line bg-white p-4 text-lg leading-loose font-medium">
        <p>
          Always paying the{' '}
          <Blank name="Which coin to pay first" value={rule.method} options={METHODS} onChange={(method) => dispatch({ type: 'rule', changes: { method } })} />
        </p>
        <p>
          uses the fewest coins{' '}
          <Blank name="When the rule holds" value={rule.scope} options={SCOPES} onChange={(scope) => dispatch({ type: 'rule', changes: { scope } })} />
        </p>
      </div>
      <Button disabled={!rule.method || !rule.scope || verdict !== null} onClick={() => dispatch({ type: 'testRule' })}>
        {rule.scope ? `Test it on ${count(testsOf(rule.scope))} payments` : 'Test it'}
      </Button>
      <Note>{verdict?.failure && <Counterexample failure={verdict.failure} />}</Note>
    </>
  )
}

function Counterexample({ failure: { till, amount, paid, best, passed } }: { failure: Failure }) {
  return (
    <>
      <p className="font-semibold">It worked on {count(passed)} {passed === 1 ? 'payment' : 'payments'}, then failed on this one.</p>
      <p className="mt-1">
        With coins of {till.join(', ')}, your rule pays {amount} as {paid.join(' + ')}. That is <strong>{paid.length} coins</strong>. But {best.length === 1 ? `a single ${best[0]}` : best.join(' + ')} does it with{' '}
        <strong>{best.length}</strong>.
      </p>
      <p className="mt-1">No smaller amount breaks this rule in the tests.</p>
    </>
  )
}

function Found() {
  return (
    <div className="animate-enter space-y-4 motion-reduce:animate-none">
      <p className="text-lg font-semibold">Your rule gets all {count(testsOf('nested'))} payments right.</p>
      <div className="plate space-y-1 text-center text-xl font-bold">
        <p>Take the largest coin that fits.</p>
        <p>Never take it back.</p>
        <p>Repeat.</p>
      </div>
      <p>
        This is <strong>the greedy algorithm</strong>. It takes what looks best right now and never looks ahead. That makes it very fast, and sometimes wrong.
      </p>
      <p>
        <Kind>Agreement, not yet a proof.</Kind> Every test compared your coins with a slower method that builds the best answer for every smaller amount first. Next,
        see why the coins have to divide.
      </p>
    </div>
  )
}
