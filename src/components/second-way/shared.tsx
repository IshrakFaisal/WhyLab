import type { ReactNode } from 'react'
import type { Point } from '../bench/geometry'

/** Conventional for these drawings: points listed as pairs. */
export const line = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))

const TONES = { V: 'fill-volt', I: 'fill-amp', R: 'fill-ohm', plain: 'fill-chalk', quiet: 'fill-chalk-muted' }

interface LabelProps {
  x: number
  y: number
  size: number
  tone?: keyof typeof TONES
  anchor?: 'start' | 'middle' | 'end'
  /** Figures are set in the instrument typeface. */
  figure?: boolean
  children: ReactNode
}

export function Label({ x, y, size, tone = 'plain', anchor = 'middle', figure = false, children }: LabelProps) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} className={`${TONES[tone]} ${figure ? 'font-mono font-medium' : 'font-medium'}`}>
      {children}
    </text>
  )
}

/** A measured length with end marks, drawn beside the thing it measures. */
export function Span({ from, to, tone }: { from: Point; to: Point; tone: 'V' | 'R' }) {
  const upright = from.x === to.x
  const tick = (p: Point) => (upright ? `M${p.x - 7} ${p.y}h14` : `M${p.x} ${p.y - 7}v14`)
  return <path d={`M${from.x} ${from.y}L${to.x} ${to.y}${tick(from)}${tick(to)}`} className={tone === 'V' ? 'stroke-volt' : 'stroke-ohm'} strokeWidth={2.5} fill="none" />
}

/** An arrow whose thickness follows the current. */
export function CurrentArrow({ x, y, length, turn, amps, unit }: Point & { length: number; turn: 0 | 90; amps: number; unit: number }) {
  if (Math.abs(amps) < 1e-9) return <circle cx={x} cy={y} r={unit * 2.4} className="fill-bench stroke-chalk-muted" strokeWidth={unit} />
  const thick = unit * (1.6 + 1.7 * Math.min(4, Math.abs(amps)))
  const head = thick * 1.25 + unit * 2.5
  const half = length / 2
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${turn + (amps < 0 ? 180 : 0)})`}
      d={`M${-half} ${-thick / 2}H${half - head}V${-head * 0.8}L${half} 0L${half - head} ${head * 0.8}V${thick / 2}H${-half}Z`}
      className="fill-amp stroke-bench"
      strokeWidth={unit * 0.8}
      strokeLinejoin="round"
    />
  )
}
