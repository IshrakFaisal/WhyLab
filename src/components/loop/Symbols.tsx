import type { Three } from '../../simulations/kvl/loop'
import { formatVolts } from '../../lessons/kvl/readings'

/** Voltages round the loop: V for the battery, V₁ to V₃ for the coils. */
export function Volts({ coil }: { coil?: 1 | 2 | 3 }) {
  return (
    <span className="font-math font-semibold whitespace-nowrap text-volt-ink">
      <i>V</i>
      {coil && <sub className="text-[0.62em]">{coil}</sub>}
    </span>
  )
}

/** V = V₁ + V₂ + V₃, with the live voltages underneath. */
export function LiveLoop({ supply, drops }: { supply: number; drops: Three<number> }) {
  const values = [supply, ...drops].map(formatVolts)
  return (
    <div role="group" aria-label={`Battery voltage equals coil 1 plus coil 2 plus coil 3: ${values[0]} equals ${values.slice(1).join(' plus ')} volts`}>
      <div aria-hidden="true" className="flex items-start justify-between text-center">
        {values.map((value, i) => (
          <div key={i} className="contents">
            {i > 0 && <span className="text-3xl leading-12 text-muted">{i === 1 ? '=' : '+'}</span>}
            <div>
              <div className="text-4xl leading-12">{i ? <Volts coil={i as 1 | 2 | 3} /> : <Volts />}</div>
              <div className="font-mono text-sm font-medium text-volt-ink">{value} V</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
