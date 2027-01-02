import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { type Point, toPath } from './geometry'

/** A round wire tinted by its voltage: grey at 0 V, amber at 12 V and above. */
export function Wire({ points, voltage = 0, width }: { points: readonly Point[]; voltage?: number; width: number }) {
  const d = toPath(points)
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} strokeWidth={width * 1.1} stroke="#000" opacity={0.3} transform={`translate(0 ${width * 0.7})`} />
      <path d={d} strokeWidth={width} style={{ stroke: voltageColour(voltage) }} />
      <path d={d} strokeWidth={width * 0.2} stroke="#fff" opacity={0.3} transform={`translate(${-width * 0.16} ${-width * 0.22})`} />
    </g>
  )
}

export function voltageColour(voltage: number): string {
  const share = Math.round(82 * Math.min(1, voltage / (MAX_CELLS * CELL_VOLTAGE)))
  return `color-mix(in oklab, var(--color-volt) ${share}%, var(--color-wire))`
}
