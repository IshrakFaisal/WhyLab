import { useEffect, useId, useRef, useState } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { formatChange, formatVolts } from '../../lessons/kvl/readings'
import { inducedLoop, RING } from '../../simulations/kvl/loop'
import { formatCurrent } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt, type Point } from '../bench/geometry'
import { Meter } from '../bench/Meter'
import { MotionButton, Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'
import { Landscape } from './Landscape'

const WIDE = { width: 1000, height: 700, left: 230, right: 770, top: 140, bottom: 400, core: 96, coil: { radius: 28, perCm: 34 }, meterX: 120, meter: 50, text: 18, wire: 8, charge: { radius: 4.5, spacing: 26, speedPerAmp: 50 }, strip: { x: 40, y: 470, width: 920, height: 222 } }
const TALL = { width: 400, height: 448, left: 96, right: 304, top: 66, bottom: 216, core: 50, coil: { radius: 15, perCm: 17 }, meterX: 46, meter: 32, text: 13, wire: 5, charge: { radius: 3, spacing: 16, speedPerAmp: 28 }, strip: { x: 6, y: 282, width: 388, height: 158 } }
const RINGS = 5
/** Fastest change the slider allows, in Wb/s. */
export const MAX_FLUX_RATE = 4

const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))

interface Props {
  rate: number
  onRate: (rate: number) => void
}

/** A loop with no battery, around a magnet whose field is changing. */
export function MagnetRing({ rate, onRate }: Props) {
  const layout = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !paused && !reducedMotion
  const id = useId()
  const { left, right, top, bottom, core, coil, meterX, meter, text, strip } = layout
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 }
  const { current, drops } = inducedLoop(rate)
  const startOf = (cm: number) => middle.x - (cm * coil.perCm) / 2
  const caption = { fontSize: text, className: 'fill-chalk font-medium', textAnchor: 'middle' as const, 'aria-hidden': true }
  const parts = [
    { name: 'Top coil', y: top, cm: RING.first, volts: drops[0] },
    { name: 'Bottom coil', y: bottom, cm: RING.second, volts: drops[1] },
  ]

  return (
    <div className="on-bench">
      <Stage
        layout={{ width: layout.width, height: layout.height, strip, topWire: 0, rightWire: layout.width }}
        label="A loop around a magnet, with no battery"
        action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
        caption={<span className="font-medium text-chalk">A walk round the loop, adding only the coils</span>}
      >
        <rect {...strip} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
        <Field {...middle} radius={core} rate={rate} running={running} />
        <text x={middle.x} y={middle.y + text * 0.35} {...caption}>
          magnet
        </text>

        <Wire width={layout.wire} points={corners([left, top], [right, top], [right, bottom], [left, bottom], [left, top])} />
        {parts.map(({ name, y, cm }) => (
          <CoilGraphic key={name} x={startOf(cm)} y={y} {...coil} woundLength={cm} liveLength={cm} glow={glowAt(current)} />
        ))}
        {/* Conventional current runs clockwise, so electrons run the other way. */}
        <ChargeFlow {...layout.charge} current={current} running={running} path={corners([left, top], [left, bottom], [right, bottom], [right, top], [left, top])} />

        {/* Each meter and its leads stay on their own side, outside the magnet. */}
        {parts.map(({ name, y, cm, volts }, i) => {
          const outside = y + (i ? 1 : -1) * coil.radius * 1.9
          const near = startOf(cm) - coil.perCm * 0.45
          const far = startOf(cm) + cm * coil.perCm + coil.perCm * 0.45
          return (
            <g key={name}>
              <path d={`M${near} ${y}V${outside - (i ? 8 : -8)}H${meterX + 4}V${y}M${far} ${y}V${outside}H${meterX - 4}V${y}`} fill="none" className="stroke-chalk-muted" strokeWidth={layout.wire * 0.25} />
              <Meter x={meterX} y={y} radius={meter} max={4} unit="V" shown={volts} name={`${name} voltage`} reading={formatVolts(volts)} />
              <text x={middle.x + core * 1.3} y={y + (i ? -text * 0.9 : text * 1.7)} {...caption}>
                {cm} Ω
              </text>
            </g>
          )
        })}
        <Meter x={right} y={middle.y} radius={meter} max={4} unit="A" shown={current} name="Current" reading={formatCurrent(current)} />

        <Landscape
          box={strip}
          range={[-MAX_FLUX_RATE, 0]}
          text={layout.text}
          running={running}
          stretches={parts.map(({ volts }, i) => ({
            from: strip.x + strip.width * (i ? 0.58 : 0.2),
            to: strip.x + strip.width * (i ? 0.82 : 0.42),
            change: -volts,
            label: volts ? `${formatChange(-volts)} V` : undefined,
          }))}
          summary={`A walk round the loop: top coil ${formatChange(-drops[0])}, bottom coil ${formatChange(-drops[1])} volts. It ends ${formatVolts(rate)} volts below where it began.`}
        />
      </Stage>
      <div className="mx-auto mt-2 max-w-2xl px-2 text-chalk">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="font-medium">
            How fast the magnet’s field changes
          </label>
          <output htmlFor={id} className="font-mono">
            {rate} Wb/s
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={MAX_FLUX_RATE}
          step={0.5}
          value={rate}
          aria-valuetext={`${rate} webers per second`}
          onChange={(event) => onRate(Number(event.target.value))}
          className="h-11 w-full cursor-pointer accent-volt"
        />
      </div>
    </div>
  )
}

/** Rings that spread outwards while the field grows. An illustration: only their speed means anything. */
function Field({ x, y, radius, rate, running }: Point & { radius: number; rate: number; running: boolean }) {
  const rings = useRef<SVGGElement>(null)
  const phase = useRef(0)
  function place() {
    const circles = rings.current?.children
    if (!circles) return
    for (let i = 0; i < circles.length; i += 1) {
      const share = ((i + phase.current) / RINGS) % 1
      circles[i]!.setAttribute('r', (radius * (0.45 + 0.55 * share)).toFixed(1))
      circles[i]!.setAttribute('opacity', (0.9 * (1 - share)).toFixed(2))
    }
  }
  useEffect(place)
  useAnimationLoop((seconds) => {
    phase.current = (phase.current + rate * 0.5 * seconds) % RINGS
    place()
  }, running && rate > 0)
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r={radius} fill="#2b2547" stroke="#6b5fa8" strokeWidth={2} />
      <g ref={rings} fill="none" stroke="#b3a6f2" strokeWidth={2}>
        {Array.from({ length: RINGS }, (_, i) => (
          <circle key={i} />
        ))}
      </g>
    </g>
  )
}
