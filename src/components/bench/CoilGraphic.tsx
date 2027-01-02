import { memo, useId } from 'react'
import { COIL_LENGTH } from '../../simulations/ohms-law/bench'

interface Props {
  x: number
  y: number
  radius: number
  perCm: number
  /** Length of wire wound on the former, in cm. */
  woundLength?: number
  /** Length that carries current, in cm, measured from the left. */
  liveLength: number
  /** 0 is cold, 1 is glowing at full brightness. */
  glow: number
}

const TURNS_PER_CM = 2

export function CoilGraphic({ x, y, radius, perCm, woundLength = COIL_LENGTH.max, liveLength, glow }: Props) {
  const id = useId()
  const live = liveLength * perCm
  const hot =
    glow < 0.5
      ? `color-mix(in oklab, #f0531c ${Math.round(glow * 200)}%, #cfc6b8)`
      : `color-mix(in oklab, #ffe3a6 ${Math.round((glow - 0.5) * 200)}%, #f0531c)`

  return (
    <g aria-hidden="true">
      <clipPath id={`${id}-live`}>
        <rect x={x - 4} y={y - radius * 2} width={live + 6} height={radius * 4} />
      </clipPath>

      <ellipse
        cx={x + live / 2}
        cy={y}
        rx={live / 2 + radius * 6}
        ry={radius * 6}
        fill="url(#m-heat)"
        opacity={glow}
      />
      <ellipse cx={x + (woundLength * perCm) / 2} cy={y + radius * 1.25} rx={(woundLength * perCm) / 2 + radius * 0.4} ry={radius * 0.34} fill="#000" opacity={0.28} />
      <Turns x={x} y={y} radius={radius} perCm={perCm} length={woundLength} side="back" stroke="#2c3b3c" />
      <rect
        x={x - radius * 0.4}
        y={y - radius * 0.72}
        width={woundLength * perCm + radius * 0.8}
        height={radius * 1.44}
        rx={radius * 0.3}
        fill="url(#m-round-tube)"
      />
      <Turns x={x} y={y} radius={radius} perCm={perCm} length={woundLength} side="front" stroke="#7f7d76" />
      <g clipPath={`url(#${id}-live)`}>
        {glow > 0 && (
          <g opacity={glow * 0.55}>
            <Turns x={x} y={y} radius={radius} perCm={perCm} length={woundLength} side="front" stroke="#ff7a2e" wide />
          </g>
        )}
        <Turns x={x} y={y} radius={radius} perCm={perCm} length={woundLength} side="front" stroke={hot} />
      </g>
    </g>
  )
}

interface TurnsProps {
  x: number
  y: number
  radius: number
  perCm: number
  length: number
  side: 'front' | 'back'
  stroke: string
  wide?: boolean
}

const Turns = memo(function Turns({ x, y, radius, perCm, length, side, stroke, wide = false }: TurnsProps) {
  const pitch = perCm / TURNS_PER_CM
  let path = ''
  for (let turn = 0; turn < length * TURNS_PER_CM; turn += 1) {
    const start = x + turn * pitch
    path +=
      side === 'front'
        ? `M${start} ${y - radius}C${start + pitch * 0.55} ${y - radius * 0.7} ${start + pitch * 0.75} ${y + radius * 0.6} ${start + pitch * 0.6} ${y + radius}`
        : `M${start + pitch * 0.6} ${y + radius}L${start + pitch} ${y - radius}`
  }
  return (
    <path d={path} fill="none" stroke={stroke} strokeWidth={pitch * (wide ? 1.1 : 0.46)} strokeLinecap="round" />
  )
})
