import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Goal } from '../../../components/ui/Goal'
import { MACHINE_IDS, MACHINES, TRIED } from '../../../simulations/greedy/tills'
import { canContinue, caught, isKnown } from '../lesson'
import type { StageProps } from './StageProps'

export function Measure({ state, dispatch }: StageProps) {
  const { machine, trials, prediction } = state
  const finished = trials[machine].tried.length === TRIED
  return (
    <>
      <p>Move the slider to try an amount. A green lamp means no coin was wasted. A red cross means fewer coins would do. For each machine, find a red cross or try all {TRIED} amounts.</p>
      <Choices
        legend="Machine"
        layout="grid grid-cols-3 gap-2"
        options={MACHINE_IDS.map((id) => ({ value: id, label: id }))}
        value={machine}
        onChange={(id) => dispatch({ type: 'machine', machine: id })}
      />
      <Button variant="quiet" disabled={finished} onClick={() => dispatch({ type: 'tryAll' })}>
        {finished ? `All ${TRIED} amounts tried` : `Try all ${TRIED} amounts`}
      </Button>
      <ul className="space-y-3">
        {MACHINE_IDS.map((id) => (
          <Goal key={id} done={isKnown(state, id)}>
            Machine {id} {!isKnown(state, id) ? 'to settle' : caught(state, id).length ? 'wastes a coin' : `passed all ${TRIED}`}
          </Goal>
        ))}
      </ul>
      <table className="w-full text-left text-[15px]">
        <caption className="mb-1 text-left font-bold">What you have seen</caption>
        <thead>
          <tr className="border-b border-muted text-sm text-muted">
            <th scope="col" className="py-1.5 font-semibold">Coins</th>
            <th scope="col" className="py-1.5 font-semibold">Tried</th>
            <th scope="col" className="py-1.5 font-semibold">Wasted a coin on</th>
          </tr>
        </thead>
        <tbody>
          {MACHINE_IDS.map((id) => {
            const wasted = caught(state, id)
            return (
              <tr key={id} className="border-b border-line align-top">
                <th scope="row" className="py-1.5 whitespace-nowrap">
                  {id}: {[...MACHINES[id]].reverse().join(', ')}
                </th>
                <td className="py-1.5">{trials[id].tried.length}</td>
                <td className="py-1.5">{wasted.length ? wasted.slice(0, 5).join(', ') + (wasted.length > 5 ? '…' : '') : trials[id].tried.length ? 'none so far' : '–'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div aria-live="polite">
        {canContinue(state) && (
          <p>
            {prediction === 'C' ? 'You chose C, and it never wasted a coin. ' : `You trusted ${prediction}, but only C came through. `}
            Look at C’s coins. How does each one compare with the next?
          </p>
        )}
      </div>
    </>
  )
}
