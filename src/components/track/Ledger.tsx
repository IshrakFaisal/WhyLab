import type { Crash, Velocities } from '../../engine/mechanics/collision'
import { formatReading } from '../../utils/format'
import type { TrackSize } from './Track'

/** What each cart carries, as bars laid end to end, so the last end marks the total. */
interface LedgerProps {
  x: number
  y: number
  width: number
  l: TrackSize
  title: string
  unit: string
  tone: 'volt' | 'ember'
  before: readonly [number, number]
  after: readonly [number, number]
  /** What the ground has taken up, with friction. */
  ground?: number
}

const FILL = { volt: ['fill-volt', 'fill-[#b98a2b]'], ember: ['fill-ember', 'fill-[#a8432a]'] } as const

export const ledgerHeight = (l: TrackSize) => l.small * 7.4

export function Ledger({ x, y, width, l, title, unit, tone, before, after, ground = 0 }: LedgerProps) {
  const rows = [
    { name: 'Before', parts: [...before, 0] },
    { name: 'After', parts: [...after, ground] },
  ].map(({ name, parts }) => {
    let at = 0
    const bars = parts.map((value, i) => {
      const bar = { from: at, to: at + value, value, i }
      at += value
      return bar
    })
    return { name, bars: bars.filter(({ value }) => Math.abs(value) > 5e-4), total: before[0] + before[1], carts: parts[0]! + parts[1]! }
  })
  const ends = rows.flatMap(({ bars }) => bars.flatMap(({ from, to }) => [from, to]))
  const low = Math.min(0, ...ends)
  const high = Math.max(0, ...ends)
  const left = x + l.small * 3.6
  const room = width - l.small * 7.6
  const at = (value: number) => left + ((value - low) / (high - low || 1)) * room
  const thick = l.small * 0.62
  const rowY = (row: number) => y + l.small * (2.15 + row * 2.75)
  const say = rows.map(({ name, carts }) => `${name}: ${formatReading(carts)} ${unit}`).join('. ')

  return (
    <g role="img" aria-label={`${title}. ${say}${ground > 5e-4 || ground < -5e-4 ? `. The ground has ${formatReading(ground)} ${unit}` : ''}`}>
      <g aria-hidden="true">
        <text x={x} y={y + l.small * 0.9} fontSize={l.small} className="fill-chalk font-bold">
          {title}
          <tspan className="fill-chalk-muted font-medium"> in {unit}</tspan>
        </text>
        {[{ name: '1', fill: FILL[tone][0] }, { name: '2', fill: FILL[tone][1] }, ...(ground ? [{ name: 'ground', fill: 'fill-chalk-muted' }] : [])].map(({ name, fill }, i) => (
          <g key={name} transform={`translate(${x + l.small * ((title.length > 14 ? 14 : 11.4) + i * 1.9)} ${y})`}>
            <rect y={l.small * 0.2} width={l.small * 0.62} height={l.small * 0.62} rx={2} className={fill} />
            <text x={l.small * 0.85} y={l.small * 0.85} fontSize={l.small * 0.9} className="fill-chalk-muted font-medium">
              {name}
            </text>
          </g>
        ))}
        <path d={`M${at(0)} ${rowY(0) - l.small * 0.45}V${rowY(1) + l.small * 2.05}`} className="stroke-chalk-muted" strokeWidth={1.5} />
        {rows.map(({ name, bars, carts }, row) => (
          <g key={name}>
            <text x={x} y={rowY(row) + l.small * 0.95} fontSize={l.small * 0.9} className="fill-chalk-muted font-medium">
              {name}
            </text>
            {bars.map(({ from, to, i }) => (
              <rect key={i} x={Math.min(at(from), at(to))} y={rowY(row) + i * thick * 1.15} width={Math.max(1.5, Math.abs(at(to) - at(from)))} height={thick} rx={2} className={i === 2 ? 'fill-chalk-muted' : FILL[tone][i as 0 | 1]} />
            ))}
            <text x={at(high) + l.small * 0.6} y={rowY(row) + l.small * 1.05} fontSize={l.small * 1.15} className={`font-mono font-semibold ${tone === 'volt' ? 'fill-volt' : 'fill-[#ff8a66]'}`}>
              {formatReading(carts)}
            </text>
          </g>
        ))}
        {tone === 'volt' && <path d={`M${at(rows[0]!.total)} ${rowY(0) - l.small * 0.45}V${rowY(1) + l.small * 2.05}`} className="stroke-chalk" strokeWidth={2} strokeDasharray="5 5" />}
      </g>
    </g>
  )
}

const split = ({ m1, m2 }: Crash, { v1, v2 }: Velocities) => [m1 * v1, m2 * v2] as const
const energies = ({ m1, m2 }: Crash, { v1, v2 }: Velocities) => [(m1 * v1 * v1) / 2, (m2 * v2 * v2) / 2] as const

/** Room and drawing for one or both ledgers, side by side when there is space. */
export function ledgers({ crash, after, name, energy = false, friction = false }: { crash: Crash; after: Velocities; name: string; energy?: boolean; friction?: boolean }) {
  const [before, then] = [split(crash, crash), split(crash, after)]
  const ground = friction ? before[0] + before[1] - then[0] - then[1] : 0
  return {
    height: (l: TrackSize) => ledgerHeight(l) * (energy && l.tall ? 2 : 1),
    draw: (l: TrackSize) => {
      const edge = l.tall ? 10 : 30
      const half = energy && !l.tall
      const width = half ? l.width / 2 - edge * 1.5 : Math.min(l.width - edge * 2, l.tall ? 400 : 760)
      const x = energy || l.tall ? edge : (l.width - width) / 2
      return (
        <>
          <Ledger x={x} y={0} width={width} l={l} title={name} unit="kg·m/s" tone="volt" before={before} after={then} ground={ground} />
          {energy && <Ledger x={half ? l.width / 2 + edge / 2 : x} y={half ? 0 : ledgerHeight(l)} width={width} l={l} title="Kinetic energy" unit="J" tone="ember" before={energies(crash, crash)} after={energies(crash, after)} />}
        </>
      )
    },
  }
}
