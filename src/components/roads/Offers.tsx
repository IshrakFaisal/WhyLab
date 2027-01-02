import type { Run } from '../../engine/graph-algorithms/locking'
import { formatQuantity } from '../../utils/format'

/** What the town just locked offered its neighbours, in words. */
export function Offers({ run: { last, tags, locked } }: { run: Run }) {
  if (!last) return null
  const here = tags[last.town]!.cost
  const fresh = last.offers.filter(({ to, outcome }) => outcome !== 'kept' || !locked.includes(to))
  return (
    <>
      <p>
        <strong>
          {last.town} is locked at {formatQuantity(here)}.
        </strong>
        {fresh.length === 0 && ' It has nothing better to offer.'}
      </p>
      <ul className="mt-1 space-y-0.5">
        {fresh.map(({ to, toll, price, before, outcome }) => (
          <li key={to} className={outcome === 'broke' ? 'font-semibold text-fails-ink' : ''}>
            {to}: {formatQuantity(here)} {toll < 0 ? '−' : '+'} {formatQuantity(Math.abs(toll))} = {formatQuantity(price)}.{' '}
            {outcome === 'new' ? 'First tag.' : outcome === 'lower' ? `Drops from ${formatQuantity(before!)}.` : outcome === 'broke' ? `Lower than ${formatQuantity(before!)}, so its lock breaks.` : `Keeps its ${formatQuantity(before!)}.`}
          </li>
        ))}
      </ul>
    </>
  )
}
