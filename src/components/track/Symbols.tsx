import type { Crash, Velocities } from '../../engine/mechanics/collision'
import { formatReading } from '../../utils/format'

const INK = { m: 'text-ohm-ink', v: 'text-amp-ink' }

/** m₁, v₁ and so on. A dash marks the value after the crash. */
export function Part({ q, cart, after = false }: { q: 'm' | 'v'; cart: 1 | 2; after?: boolean }) {
  return (
    <span className={`font-math font-semibold whitespace-nowrap ${INK[q]}`}>
      <i>{q}</i>
      <sub className="text-[0.62em]">{cart}</sub>
      {after && '′'}
    </span>
  )
}

/** The total of mass times velocity. */
export const Total = () => <i className="font-math font-semibold text-volt-ink">p</i>

export const TheSum = ({ after = false }: { after?: boolean }) => (
  <span className="whitespace-nowrap">
    <Part q="m" cart={1} />
    <Part q="v" cart={1} after={after} /> + <Part q="m" cart={2} />
    <Part q="v" cart={2} after={after} />
  </span>
)

/** The law with a crash's own numbers, before and after. */
export function LiveTotal({ crash, after }: { crash: Crash; after: Velocities }) {
  const rows = [
    { name: 'Before', speeds: crash as Velocities, dash: false },
    { name: 'After', speeds: after, dash: true },
  ]
  return (
    <dl className="space-y-4 text-center">
      {rows.map(({ name, speeds, dash }) => {
        const parts = [crash.m1 * speeds.v1, crash.m2 * speeds.v2] as const
        return (
          <div key={name}>
            <dt className="text-sm text-muted">{name}</dt>
            <dd>
              <span className="block text-3xl leading-tight">
                <TheSum after={dash} />
              </span>
              <span className="font-mono text-[15px]">
                {formatReading(parts[0])} {parts[1] < -5e-4 ? '−' : '+'} {formatReading(Math.abs(parts[1]))} ={' '}
                <strong className="text-lg text-volt-ink">{formatReading(parts[0] + parts[1])}</strong> kg·m/s
              </span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
