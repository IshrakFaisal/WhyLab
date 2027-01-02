interface Trial {
  amount: number
  machine: number
  fewest: number
}

/** One lamp for each amount. Dark until tried, green when no coin was wasted, red with a cross when one was. */
export function Lamps({ max, seen, at }: { max: number; seen: readonly Trial[]; at: number }) {
  return (
    <ol aria-label="Amounts tried" className="mx-auto mt-3 grid max-w-4xl grid-cols-12 gap-1 px-2 lg:grid-cols-24">
      {Array.from({ length: max }, (_, i) => {
        const amount = i + 1
        const trial = seen.find((one) => one.amount === amount)
        const waste = trial && trial.machine > trial.fewest
        const look = !trial ? 'border-bench-line text-chalk-muted' : waste ? 'border-[#ff9d7e] bg-[#5a2415] text-white' : 'border-ohm/60 bg-[#173f2c] text-ohm'
        return (
          <li key={amount} className={`grid place-items-center rounded-md border-2 py-0.5 text-sm leading-tight font-bold tabular-nums ${look} ${amount === at ? 'ring-2 ring-volt' : ''}`}>
            {amount}
            <span aria-hidden="true" className="text-xs">
              {!trial ? '·' : waste ? '✕' : '✓'}
            </span>
            <span className="sr-only">{!trial ? 'not tried' : waste ? `wasted: ${trial.machine} coins, ${trial.fewest} would do` : `fine: ${trial.machine}`}</span>
          </li>
        )
      })}
    </ol>
  )
}
