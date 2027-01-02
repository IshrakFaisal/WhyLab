import type { ReactNode } from 'react'
import type { Steady } from '../../simulations/norton/box'
import type { StandIn } from '../../simulations/thevenin/box'
import { formatVolts } from '../../lessons/thevenin/readings'
import { formatCurrent, formatResistance } from '../../utils/format'
import { Sym, Value } from '../ui/Equation'

/** Part of a stand-in: Vₜₕ and Rₜₕ for a battery and coil, or Iₙ and Rₙ for a steady source and coil. */
export function Hidden({ q, sub = 'th' }: { q: 'V' | 'I' | 'R'; sub?: 'th' | 'N' }) {
  return (
    <span className={`font-math font-semibold whitespace-nowrap ${{ V: 'text-volt-ink', I: 'text-amp-ink', R: 'text-ohm-ink' }[q]}`}>
      <i>{q}</i>
      <sub className="text-[0.55em]">{sub}</sub>
    </span>
  )
}

/** V = Vth − I × Rth, with the live numbers underneath. */
export function LiveStandIn({ standIn, voltage, current }: { standIn: StandIn; voltage: number; current: number }) {
  const ohms = formatResistance(standIn.resistance)
  const columns = [
    { symbol: <Sym q="V" />, value: <Value q="V">{formatVolts(voltage)} V</Value> },
    { symbol: '=' },
    { symbol: <Hidden q="V" />, value: <Value q="V">{formatVolts(standIn.voltage)} V</Value> },
    { symbol: '−' },
    { symbol: <Sym q="I" />, value: <Value q="I">{formatCurrent(current)} A</Value> },
    { symbol: '×' },
    { symbol: <Hidden q="R" />, value: <Value q="R">{ohms} Ω</Value> },
  ]
  return (
    <LiveRow
      columns={columns}
      label={`Terminal voltage equals stand-in battery minus current times stand-in coil: ${formatVolts(voltage)} volts equals ${formatVolts(standIn.voltage)} volts minus ${formatCurrent(current)} amperes times ${ohms} ohms`}
    />
  )
}

/** I = IN − V ÷ RN, with the live numbers underneath. */
export function LiveSteady({ steady, voltage, current }: { steady: Steady; voltage: number; current: number }) {
  const ohms = formatResistance(steady.coil)
  const columns = [
    { symbol: <Sym q="I" />, value: <Value q="I">{formatCurrent(current)} A</Value> },
    { symbol: '=' },
    { symbol: <Hidden q="I" sub="N" />, value: <Value q="I">{formatCurrent(steady.amps)} A</Value> },
    { symbol: '−' },
    { symbol: <Sym q="V" />, value: <Value q="V">{formatVolts(voltage)} V</Value> },
    { symbol: '÷' },
    { symbol: <Hidden q="R" sub="N" />, value: <Value q="R">{ohms} Ω</Value> },
  ]
  return (
    <LiveRow
      columns={columns}
      label={`Load current equals steady source minus voltage divided by stand-in coil: ${formatCurrent(current)} amperes equals ${formatCurrent(steady.amps)} amperes minus ${formatVolts(voltage)} volts divided by ${ohms} ohms`}
    />
  )
}

function LiveRow({ columns, label }: { columns: readonly { symbol: ReactNode; value?: ReactNode }[]; label: string }) {
  return (
    <div role="group" aria-label={label}>
      <div aria-hidden="true" className="flex items-start justify-between text-center">
        {columns.map(({ symbol, value }, i) => (
          <div key={i} className={value ? '' : 'text-muted'}>
            <div className={`leading-12 ${value ? 'text-4xl' : 'text-3xl'}`}>{symbol}</div>
            {value && <div className="text-sm">{value}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
