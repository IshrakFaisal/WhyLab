import type { Run } from '../../engine/graph-algorithms/locking'
import { formatQuantity } from '../../utils/format'

/** What the method knows so far. */
export function TagTable({ towns, run }: { towns: readonly string[]; run: Run }) {
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Each town’s tag so far</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          {['Town', 'Tag', 'Comes from', 'Locked'].map((heading) => (
            <th key={heading} scope="col" className="py-1.5 font-semibold">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {towns.map((town) => {
          const tag = run.tags[town]
          const order = run.locked.indexOf(town)
          return (
            <tr key={town} className={`border-b border-line ${run.last?.town === town ? 'bg-volt/20' : ''}`}>
              <th scope="row" className="py-1 pl-1 font-bold">
                {town}
              </th>
              <td className="py-1 font-mono font-medium text-volt-ink">{tag ? formatQuantity(tag.cost) : '–'}</td>
              <td className="py-1">{tag?.via ?? '–'}</td>
              <td className="py-1">{order < 0 ? '–' : `✓ ${ordinal(order + 1)}`}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
