import { Offers } from '../../../components/roads/Offers'
import { Button } from '../../../components/ui/Button'
import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { isDone } from '../../../engine/graph-algorithms/locking'
import { MAIN_MAP } from '../../../simulations/dijkstra/maps'
import { canContinue, hasCleanRun } from '../lesson'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { run, broke, attempts, prediction } = state
  const towns = MAIN_MAP.towns.length
  const done = isDone(run)
  return (
    <>
      <p>
        Tap a town with a dashed tag to lock its price. It then offers each neighbour its own price plus the toll. If a
        locked town gets a lower offer, its lock breaks and you have to lock it again.
      </p>
      <ul className="space-y-3">
        <Goal done={broke}>Make a lock break.</Goal>
        <Goal done={hasCleanRun(state)}>Lock all {towns} towns without a single lock breaking.</Goal>
      </ul>
      <Button variant={done ? 'primary' : 'quiet'} disabled={run.locks === 0} onClick={() => dispatch({ type: 'unlockAll' })}>
        Unlock everything
      </Button>
      <Note>
        {done ? (
          <p>
            <strong>
              Every town is locked, in {run.locks} {run.locks === towns ? 'locks' : `locks. ${towns} would have been enough`}.
            </strong>{' '}
            G ends at {run.tags.G!.cost}, whatever order you use. {run.locks > towns && 'A bad order only wastes work.'}
          </p>
        ) : (
          run.last && <Offers run={run} />
        )}
      </Note>
      {canContinue(state) && (
        <p>
          {prediction.saved && `You said ${prediction.sure} could never drop${prediction.sure === 'C' ? ', and it never did' : ', but C is the one that never does'}. You gave D ${prediction.tag}. `}
          C offers D 2 + 3 = 5. So what did your clean order have that the broken one didn’t?
        </p>
      )}
      {attempts.length > 0 && (
        <table className="w-full text-left text-[15px]">
          <caption className="mb-1 text-left font-bold">Your finished tries</caption>
          <thead>
            <tr className="border-b border-muted text-sm text-muted">
              <th scope="col" className="py-1.5 font-semibold">
                Order
              </th>
              <th scope="col" className="py-1.5 text-right font-semibold">
                Locks
              </th>
            </tr>
          </thead>
          <tbody>
            {attempts.map(({ order, locks }, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-1 font-mono break-all">{order}</td>
                <td className="py-1 text-right font-mono">
                  {locks}
                  {locks === towns && ' ✓'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
