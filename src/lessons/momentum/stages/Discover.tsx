import { FormulaInput } from '../../../components/FormulaInput'
import { CrashTable } from '../../../components/track/CrashTable'
import { LiveTotal } from '../../../components/track/Symbols'
import { Button } from '../../../components/ui/Button'
import { Kind, Note } from '../../../components/ui/Note'
import { collide } from '../../../engine/mechanics/collision'
import { testCrashes } from '../../../simulations/momentum/crashes'
import { type TotalFailure, totalsOf } from '../../../simulations/momentum/totals'
import { formatReading } from '../../../utils/format'
import { HEAD_ON, HEAVY, type MomentumState, readTotal, WHY } from '../lesson'
import type { StageProps } from './StageProps'

const COUNT = testCrashes().length
const IDEAS = ['v1 + v2', 'm1*v1^2 + m2*v2^2']

export function Discover({ state, dispatch }: StageProps) {
  const { source, verdict, found, readings } = state
  if (found) return <Found plain={found.plain} source={source} crash={state.crash} />
  const parsed = readTotal(source)
  // Students who skipped the log still get crashes to compare.
  const log = readings.length ? readings : [HEAVY, HEAD_ON, WHY]
  return (
    <>
      <p>
        Build one number out of masses and velocities that comes out the same before and after <strong>every</strong> crash.
      </p>
      <FormulaInput longest={17}
        target={{ symbol: 'Total', name: 'the total' }}
        hint="Use m1, v1, m2 and v2 with + - * / ^ and ( ). Velocities to the left are negative."
        value={source}
        error={parsed.ok ? null : parsed.error}
        onChange={(value) => dispatch({ type: 'write', source: value })}
        lowerCase
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!parsed.ok || verdict !== null} onClick={() => dispatch({ type: 'testTotal' })}>
          Test it on {COUNT} crashes
        </Button>
        {IDEAS.filter((idea) => idea !== source).map((idea) => (
          <Button key={idea} variant="quiet" onClick={() => dispatch({ type: 'write', source: idea })}>
            Try {idea}
          </Button>
        ))}
      </div>
      <Note>
        {verdict?.trivial ? (
          <p>
            <strong>True, but empty.</strong> This total never uses the velocities, so no crash could ever change it. Put the motion in.
          </p>
        ) : (
          verdict?.failure && <Counterexample failure={verdict.failure} />
        )}
      </Note>
      <CrashTable crashes={log} total={parsed.ok ? (crash) => totalsOf(parsed.node, crash) : undefined} />
    </>
  )
}

function Counterexample({ failure: { crash, totals, passed } }: { failure: TotalFailure }) {
  const { before, after } = totals
  const speeds = collide(crash)
  return (
    <>
      <p className="font-semibold">{passed ? `It survived ${passed} ${passed === 1 ? 'crash' : 'crashes'}, then this one changed it.` : 'This crash changes it.'}</p>
      <p className="mt-1">
        {formatReading(crash.m1)} kg at {formatReading(crash.v1)} m/s meets {formatReading(crash.m2)} kg at {formatReading(crash.v2)} m/s, bounciness {formatReading(crash.e)}. They leave at{' '}
        {formatReading(speeds.v1)} and {formatReading(speeds.v2)} m/s.{' '}
        {before.ok && after.ok ? (
          <>
            Your total goes from <strong>{formatReading(before.value)}</strong> to <strong>{formatReading(after.value)}</strong>.
          </>
        ) : (
          'Your formula gives no answer there.'
        )}
      </p>
      <p className="mt-1">{crash.m1 === crash.m2 ? 'Something else has to be counted.' : 'The carts have different masses. Should they count the same?'}</p>
    </>
  )
}

function Found({ plain, source, crash }: { plain: boolean; source: string; crash: MomentumState['crash'] }) {
  return (
    <div className="animate-enter space-y-4 motion-reduce:animate-none">
      <p className="text-lg font-semibold">No crash out of {COUNT} changed it.</p>
      {!plain && (
        <p>
          Your total, <span className="font-mono">{source.trim()}</span>, is built from a simpler one that is kept too:
        </p>
      )}
      <div className="plate">
        <LiveTotal crash={crash} after={collide(crash)} />
      </div>
      <p>
        Mass times velocity is called <strong>momentum</strong>. Direction matters: momentum to the left counts as negative. Add up both carts, and the total is
        the same before and after.
      </p>
      <p>
        <Kind>Agreement, not yet a proof.</Kind> {COUNT} crashes is a lot, but not all crashes. This track is also programmed with the physics, so it shows the law
        rather than proving it. Next, see where it comes from.
      </p>
    </div>
  )
}
