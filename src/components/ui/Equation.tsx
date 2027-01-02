import type { ReactNode } from 'react'

const INK = { V: 'text-volt-ink', I: 'text-amp-ink', R: 'text-ohm-ink' }

/** A symbol in its quantity's colour. */
export function Sym({ q }: { q: 'V' | 'I' | 'R' }) {
  return <i className={`font-math font-semibold ${INK[q]}`}>{q}</i>
}

/** A measured value in its quantity's colour. */
export function Value({ q, children }: { q: 'V' | 'I' | 'R'; children: ReactNode }) {
  return <span className={`font-mono font-medium whitespace-nowrap ${INK[q]}`}>{children}</span>
}

/** V = I × R, with the live numbers underneath each symbol. */
export function LiveLaw({ voltage, current, resistance }: { voltage: string; current: string; resistance: string }) {
  const columns = [
    { symbol: <Sym q="V" />, value: <Value q="V">{voltage} V</Value> },
    { symbol: '=', value: '' },
    { symbol: <Sym q="I" />, value: <Value q="I">{current} A</Value> },
    { symbol: '×', value: '' },
    { symbol: <Sym q="R" />, value: <Value q="R">{resistance} Ω</Value> },
  ]
  return (
    <div role="group" aria-label={`V equals I times R: ${voltage} volts, ${current} amperes, ${resistance} ohms`}>
      <div aria-hidden="true" className="flex items-start justify-between gap-1 text-center">
        {columns.map(({ symbol, value }, i) => (
          <div key={i} className={i % 2 ? 'text-muted' : 'min-w-20'}>
            <div className="text-5xl leading-none">{symbol}</div>
            <div className="mt-2 text-[15px]">{value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
