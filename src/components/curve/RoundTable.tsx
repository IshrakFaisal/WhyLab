import type { FormulaNode } from '../../engine/expression-parser/ast'
import { formulaOf, type Start } from '../../simulations/newton-raphson/curves'
import { agrees, claimAt, lineAt } from '../../simulations/newton-raphson/lines'
import { formatQuantity } from '../../utils/format'
import { Letter, Next } from './Symbols'

/** Four decimals keep the columns narrow. Whether a formula agrees is decided from the exact values. */
const short = (value: number) => (Number.isFinite(value) ? formatQuantity(Number(value.toFixed(4))) : 'none')

/** One row for each line followed. */
export function RoundTable({ rows, claim }: { rows: readonly Start[]; claim?: FormulaNode }) {
  const head = 'py-1.5 pr-2 align-bottom font-semibold last:pr-0'
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Lines followed so far</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className={head}>
            guess <span className="block text-lg leading-tight"><Letter q="x" /></span>
          </th>
          <th scope="col" className={head}>
            height <span className="block text-lg leading-tight"><Letter q="f" /></span>
          </th>
          <th scope="col" className={head}>
            slope <span className="block text-lg leading-tight"><Letter q="s" /></span>
          </th>
          <th scope="col" className={head}>
            lands at <span className="block text-lg leading-tight"><Next /></span>
          </th>
          {claim && (
            <th scope="col" className={`${head} text-right`}>
              yours
            </th>
          )}
        </tr>
      </thead>
      {groups(rows).map(({ name, starts }) => (
        <tbody key={name}>
          <tr>
            <th scope="colgroup" colSpan={claim ? 5 : 4} className="pt-2 text-sm font-semibold text-muted">
              on {name}
            </th>
          </tr>
          {starts.map((at) => {
            const line = lineAt(at)
            const yours = claim && claimAt(claim, line)
            const right = yours && agrees(yours, line.next)
            return (
              <tr key={at.start} className="border-b border-line font-mono">
                <td className="py-1.5 pr-2">{short(line.x)}</td>
                <td className="py-1.5 pr-2">{short(line.height)}</td>
                <td className="py-1.5 pr-2">{short(line.slope)}</td>
                <td className="py-1.5 pr-2 font-semibold">{short(line.next)}</td>
                {yours && (
                  <td className={`py-1.5 text-right font-semibold whitespace-nowrap ${right ? 'text-holds-ink' : 'text-fails-ink'}`}>
                    {yours.ok ? short(yours.value) : 'none'} <span aria-hidden="true">{right ? '✓' : '✗'}</span>
                    <span className="sr-only">{right ? 'right' : 'wrong'}</span>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      ))}
    </table>
  )
}

function groups(rows: readonly Start[]) {
  const names = [...new Set(rows.map(({ spec }) => formulaOf(spec)))]
  return names.map((name) => ({ name, starts: rows.filter(({ spec }) => formulaOf(spec) === name) }))
}
