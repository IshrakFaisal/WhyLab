import { bestTable, type Till } from '../../engine/change/change'

/** Works out the best payment of one amount from the best payments of smaller ones. */
export function PayTable({ till, amount }: { till: Till; amount: number }) {
  const table = bestTable(till, amount)
  const best = table[amount]!.count
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="mb-1 text-left font-bold">Three ways to start paying {amount}</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className="py-1.5 font-semibold">Start with</th>
          <th scope="col" className="py-1.5 font-semibold">Left to pay</th>
          <th scope="col" className="py-1.5 text-right font-semibold">Coins in all</th>
        </tr>
      </thead>
      <tbody>
        {[...till].reverse().map((coin) => {
          const rest = coin <= amount ? table[amount - coin]!.count : null
          return (
            <tr key={coin} className="border-b border-line">
              <th scope="row" className="py-1.5">{coin}</th>
              <td className="py-1.5">{rest === null ? 'too big' : rest === 0 ? '0' : `${amount - coin}, at best ${rest} ${rest === 1 ? 'coin' : 'coins'}`}</td>
              <td className="py-1.5 text-right font-mono">{rest === null ? '–' : rest + 1 === best ? <strong>1 + {rest} = {best} ✓</strong> : `1 + ${rest} = ${rest + 1}`}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
