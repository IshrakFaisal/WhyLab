import type { Point } from './geometry'

interface Props extends Point {
  radius: number
  /** Needle position; may lag behind the true value while it settles. */
  shown: number
  reading: string
  max: number
  unit: 'V' | 'A' | 'Ω'
  name: string
  /** A meter that gives no reading. */
  broken?: boolean
}

const SWEEP = 62 // degrees either side of vertical

/** A round meter with a white enamel dial, a moving needle and an exact digital reading. */
export function Meter({ x, y, radius: r, shown, reading, max, unit, name, broken = false }: Props) {
  const ink = { V: 'var(--color-volt-ink)', A: 'var(--color-amp-ink)', Ω: 'var(--color-ohm-ink)' }[unit]
  const bright = { V: '#e99a0c', A: '#1f8fe0', Ω: '#2fa764' }[unit]
  const pivot = r * 0.22
  const angle = -SWEEP + Math.min(1, Math.max(0, shown / max)) * SWEEP * 2
  const arc = (to: number) => {
    const at = (degrees: number) => `${r * 0.9 * Math.sin((degrees * Math.PI) / 180)} ${pivot - r * 0.9 * Math.cos((degrees * Math.PI) / 180)}`
    return `M${at(-SWEEP)}A${r * 0.9} ${r * 0.9} 0 0 1 ${at(to)}`
  }
  return (
    <g transform={`translate(${x} ${y})`} role="img" aria-label={broken ? `${name}: no reading` : `${name}: ${reading} ${unit}`}>
      <circle r={r * 1.02} cy={r * 0.1} fill="#000" opacity={0.35} />
      <circle r={r} fill="url(#m-bezel)" />
      <circle r={r * 0.91} fill="url(#m-enamel)" />
      <path d={arc(SWEEP)} fill="none" stroke="#1a3338" strokeWidth={r * 0.045} opacity={0.16} />
      {!broken && angle > -SWEEP + 0.5 && <path d={arc(angle)} fill="none" stroke={bright} strokeWidth={r * 0.075} />}
      {Array.from({ length: 9 }, (_, i) => (
        <line
          key={i}
          y1={-r * 0.83}
          y2={-r * (i % 4 === 0 ? 0.66 : 0.74)}
          stroke="#1a3338"
          strokeWidth={r * (i % 4 === 0 ? 0.04 : 0.025)}
          transform={`translate(0 ${pivot}) rotate(${-SWEEP + (i * SWEEP) / 4})`}
        />
      ))}
      {!broken && (
        <line
          y1={r * 0.1}
          y2={-r * 0.8}
          stroke={ink}
          strokeWidth={r * 0.06}
          strokeLinecap="round"
          transform={`translate(0 ${pivot}) rotate(${angle})`}
        />
      )}
      <path d={`M${-r * 0.848} ${r * 0.33}A${r * 0.91} ${r * 0.91} 0 0 0 ${r * 0.848} ${r * 0.33}Z`} fill="#0d2529" />
      <circle cy={pivot} r={r * 0.1} fill={ink} />
      <text y={r * 0.64} textAnchor="middle" fontSize={r * 0.34} className="fill-white font-mono font-semibold">
        {broken ? '?' : `${reading} ${unit}`}
      </text>
    </g>
  )
}
