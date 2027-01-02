import { collide, type Crash } from '../../engine/mechanics/collision'
import type { Totals } from '../../simulations/momentum/totals'
import { formatReading } from '../../utils/format'
import { Part } from './Symbols'

/** Two decimals keep the columns narrow. Whether a total is kept is decided from the exact values. */
const short = (value: number) => formatReading(Number(value.toFixed(2)))
const pair = (a: number, b: number) => `${short(a)}, ${short(b)}`
const show = (total: Totals['before']) => (total.ok ? short(total.value) : 'none')

/** The log of crashes. Each cell gives cart 1, then cart 2. */
export function CrashTable({ crashes, total }: { crashes: readonly Crash[]; total?: (crash: Crash) => Totals }) {
  const head = 'py-1.5 pr-2 align-bottom font-semibold last:pr-0'
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Crashes so far. Each cell gives cart 1, then cart 2.</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className={head}>
            <Part q="m" cart={1} />, <Part q="m" cart={2} /> <span className="block">kg</span>
          </th>
          <th scope="col" className={head}>
            <Part q="v" cart={1} />, <Part q="v" cart={2} /> <span className="block">before</span>
          </th>
          <th scope="col" className={head}>
            <Part q="v" cart={1} after />, <Part q="v" cart={2} after /> <span className="block">after</span>
          </th>
          {total && (
            <th scope="col" className={`${head} text-right`}>
              Your total
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {crashes.map((crash) => {
          const after = collide(crash)
          const totals = total?.(crash)
          return (
            <tr key={Object.values(crash).join(' ')} className="border-b border-line font-mono">
              <td className="py-1.5 pr-2 whitespace-nowrap">{pair(crash.m1, crash.m2)}</td>
              <td className="py-1.5 pr-2 whitespace-nowrap">{pair(crash.v1, crash.v2)}</td>
              <td className="py-1.5 pr-2 whitespace-nowrap">{pair(after.v1, after.v2)}</td>
              {totals && (
                <td className={`py-1.5 text-right font-semibold whitespace-nowrap ${totals.kept ? 'text-holds-ink' : 'text-fails-ink'}`}>
                  {show(totals.before)} → {show(totals.after)} <span aria-hidden="true">{totals.kept ? '✓' : '✗'}</span>
                  <span className="sr-only">{totals.kept ? 'kept' : 'changed'}</span>
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
