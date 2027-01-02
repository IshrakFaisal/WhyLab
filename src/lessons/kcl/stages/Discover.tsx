import type { ReactNode } from 'react'
import { Bars } from '../../../components/graphs/Bars'
import { ForkTable } from '../../../components/junction/ForkTable'
import { Current, LiveFork } from '../../../components/junction/Symbols'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { readJunction } from '../../../simulations/kcl/junction'
import { formatCurrent } from '../../../utils/format'
import { firstImbalance, type Sign, type Signs, totalOf, type Wire } from '../readings'
import type { StageProps } from './StageProps'

const WIRES: { wire: Wire; name: string; symbol: ReactNode }[] = [
  { wire: 'main', name: 'Main current', symbol: <Current /> },
  { wire: 'first', name: 'Branch 1 current', symbol: <Current branch={1} /> },
  { wire: 'second', name: 'Branch 2 current', symbol: <Current branch={2} /> },
]
const SIGNS = [
  { value: '1', label: '+ add' },
  { value: '-1', label: '− subtract' },
  { value: '0', label: 'leave out' },
]

/** Keeps a minus sign on totals, and hides rounding too small for the meters to show. */
const formatTotal = (total: number) => (Math.abs(total) < 0.0005 ? '0' : `${total < 0 ? '−' : ''}${formatCurrent(Math.abs(total))}`)

export function Discover({ state, dispatch }: StageProps) {
  if (state.balanced) return <Found state={state} dispatch={dispatch} />
  const { readings, signs } = state
  const started = Object.values(signs).some((sign) => sign !== 0)
  return (
    <>
      <p>
        The currents at the fork keep changing, but together they always balance. Give each one a sign, so the total is
        zero in <strong>every</strong> row.
      </p>
      <div className="space-y-2">
        {WIRES.map(({ wire, name, symbol }) => (
          <div key={wire} className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-2">
            <span aria-hidden="true" className="text-2xl">
              {symbol}
            </span>
            <Choices
              legend={name}
              hideLegend
              layout="grid grid-cols-3 gap-1.5 text-[15px] [&>label]:px-1"
              options={SIGNS}
              value={String(signs[wire])}
              onChange={(value) => dispatch({ type: 'sign', signs: { [wire]: Number(value) as Sign } })}
            />
          </div>
        ))}
      </div>
      <Note>{started && <WrongBalance signs={signs} readings={readings} />}</Note>
      <ForkTable readings={readings} last={{ heading: 'Total', value: (r) => (started ? formatTotal(totalOf(signs, r)) : '–') }} />
    </>
  )
}

function WrongBalance({ signs, readings }: Pick<StageProps['state'], 'readings'> & { signs: Signs }) {
  const failing = firstImbalance(signs, readings)
  if (!failing) return null
  return (
    <p>
      Not yet. With {failing.firstOhms} Ω and {failing.secondOhms} Ω, the total is {formatTotal(totalOf(signs, failing))} A.
    </p>
  )
}

function Found({ state }: StageProps) {
  const live = readJunction(state.bench)
  const [main, first, second] = [live.main, live.first, live.second].map(formatCurrent) as [string, string, string]
  return (
    <>
      <p>
        Zero in all {state.readings.length} rows. What arrives along the main wire equals what leaves along the
        branches. Change the coils and watch it keep up.
      </p>
      <div className="animate-enter plate motion-reduce:animate-none">
        <LiveFork main={main} first={first} second={second} />
      </div>
      <Bars
        unit="A"
        format={formatCurrent}
        max={8}
        rows={[
          { label: 'Arriving', parts: [live.main] },
          { label: 'Leaving', parts: [live.first, live.second] },
        ]}
      />
      <p>
        You have rediscovered <strong>Kirchhoff's current law</strong>. Gustav Kirchhoff published it in 1845, while still
        a student. It holds for any number of wires: the currents arriving add up to the currents leaving.
      </p>
      <p className="text-sm text-muted">
        It follows from a conservation principle, that charge is never created or destroyed. This bench is programmed to
        obey it, so it illustrates the law rather than proving it. Meters round to
        0.001 A, so a sum can look that far out.
      </p>
    </>
  )
}
