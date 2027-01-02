/** Currents at the fork: I for the main wire, I₁ and I₂ for the branches. */
export function Current({ branch }: { branch?: 1 | 2 }) {
  return (
    <span className="font-math font-semibold whitespace-nowrap text-amp-ink">
      <i>I</i>
      {branch && <sub className="text-[0.62em]">{branch}</sub>}
    </span>
  )
}

interface Props {
  main: string
  first: string
  second: string
}

/** I = I₁ + I₂, with the live currents underneath. */
export function LiveFork({ main, first, second }: Props) {
  const columns = [
    { symbol: <Current />, value: `${main} A` },
    { symbol: '=', value: '' },
    { symbol: <Current branch={1} />, value: `${first} A` },
    { symbol: '+', value: '' },
    { symbol: <Current branch={2} />, value: `${second} A` },
  ]
  return (
    <div role="group" aria-label={`Main current equals branch 1 plus branch 2: ${main} equals ${first} plus ${second} amperes`}>
      <div aria-hidden="true" className="flex items-start justify-between gap-1 text-center">
        {columns.map(({ symbol, value }, i) => (
          <div key={i} className={i % 2 ? 'text-muted' : 'min-w-18'}>
            <div className="flex h-14 items-center justify-center text-5xl leading-none">{symbol}</div>
            <div className="mt-1 font-mono text-[15px] font-medium text-amp-ink">{value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
