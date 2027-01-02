import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { useSmoothed } from '../../hooks/useSmoothed'
import { SOURCE, type Steady } from '../../simulations/norton/box'
import { HIDDEN_COIL } from '../../simulations/thevenin/box'
import { formatQuantity } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt, pointerAt } from '../bench/geometry'
import { LengthTag } from '../bench/LengthTag'
import { SlidingContact } from '../bench/SlidingContact'
import { Wire } from '../bench/Wire'
import type { InsideProps } from './Inside'
import { corners, type ModuleLayout } from './layout'

interface Props extends InsideProps {
  steady: Steady
  onBuild?: (changes: Partial<Steady>) => void
  instant: boolean
  name: string
}

/** A steady source with one coil across the terminals. With sources off, a gap takes the source's place. */
export function SteadyInside({ layout, steady, onBuild, instant, name, source, current, voltage, running, batteryOut: off, outside }: Props) {
  const { battery, build: inner, source: circle, top, bottom, box, wire, text, charge } = layout
  const length = useSmoothed(steady.coil, instant)
  const edge = box.x + box.width
  const contact = inner.x + length * inner.perCm
  const lead = inner.x - wire * 2.2
  const upper = circle.y - circle.radius
  const lower = circle.y + circle.radius
  return (
    <g role="group" aria-label={`Inside: ${off ? 'a gap in place of the source' : `a steady source of ${formatQuantity(steady.amps)} A`} and a ${steady.coil} Ω coil across the terminals`}>
      <Wire width={wire} voltage={voltage} points={corners([battery.x, upper], [battery.x, top], [edge, top])} />
      <Wire width={wire} points={corners([battery.x, lower], [battery.x, bottom], [edge, bottom])} />
      <Wire width={wire} points={corners([lead, bottom], [lead, inner.y], [inner.x, inner.y])} />
      <CoilGraphic x={inner.x} y={inner.y} radius={inner.radius} perCm={inner.perCm} woundLength={HIDDEN_COIL.max} liveLength={length} glow={glowAt(source - current)} />
      <ChargeFlow {...charge} path={corners([battery.x, lower], [battery.x, bottom], [lead, bottom])} current={source} running={running} />
      <ChargeFlow {...charge} path={corners([lead, bottom], [lead, inner.y], [contact, inner.y], [contact, top])} current={source - current} running={running} />
      <ChargeFlow {...charge} path={corners([lead, bottom], ...outside, [contact, top])} current={current} running={running} />
      <ChargeFlow {...charge} path={corners([contact, top], [battery.x, top], [battery.x, upper])} current={source} running={running} />
      {off ? (
        [upper, lower].map((y) => <circle key={y} cx={battery.x} cy={y} r={wire * 0.9} className="fill-bench-raised stroke-wire" strokeWidth={wire * 0.5} />)
      ) : (
        <SteadySource layout={layout} amps={steady.amps} onChange={onBuild && ((amps) => onBuild({ amps }))} />
      )}
      <g aria-hidden="true">
        <LengthTag x={contact} y={inner.y + inner.radius + layout.tagGap} size={text.normal} max={edge - 6} label={`${steady.coil} Ω`} />
      </g>
      <SlidingContact
        layout={{ coil: { x: inner.x, y: inner.y, radius: inner.radius, perCm: inner.perCm }, rod: top, knob: inner.knob }}
        length={steady.coil}
        shownLength={length}
        range={HIDDEN_COIL}
        name={`${name} hidden coil`}
        onChange={onBuild && ((coil) => onBuild({ coil }))}
      />
    </g>
  )
}

/** The standard symbol: a circle, with an arrow the way current is pushed. Tap above or below, or drag. */
function SteadySource({ layout, amps, onChange }: { layout: ModuleLayout; amps: number; onChange?: (amps: number) => void }) {
  const { battery, source, top, bottom, wire } = layout
  const { radius: r } = source
  const grab = useRef<{ y: number; amps: number; moved: boolean } | null>(null)
  const { step, min, max } = SOURCE
  const set = (value: number) => onChange?.(Math.min(max, Math.max(min, value)))
  const heightOf = (event: PointerEvent<SVGGElement>) => pointerAt(event).y

  function press(event: PointerEvent<SVGGElement>) {
    event.currentTarget.setPointerCapture?.(event.pointerId)
    grab.current = { y: heightOf(event), amps, moved: false }
  }
  function move(event: PointerEvent<SVGGElement>) {
    const start = grab.current
    if (!start) return
    const steps = Math.round((start.y - heightOf(event)) / (r * 0.45))
    if (steps === 0 && !start.moved) return
    start.moved = true
    set(start.amps + steps * step)
  }
  function release(event: PointerEvent<SVGGElement>) {
    if (grab.current && !grab.current.moved) set(amps + (heightOf(event) < source.y ? step : -step))
    grab.current = null
  }
  function pressKey(event: KeyboardEvent) {
    const next = { ArrowUp: amps + step, ArrowRight: amps + step, ArrowDown: amps - step, ArrowLeft: amps - step, Home: min, End: max }[event.key]
    if (next === undefined) return
    event.preventDefault()
    set(next)
  }

  const control = onChange
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-orientation': 'vertical' as const,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': amps,
        'aria-valuetext': `${amps} amperes`,
        onPointerDown: press,
        onPointerMove: move,
        onPointerUp: release,
        onPointerCancel: () => (grab.current = null),
        onKeyDown: pressKey,
      }
    : { role: 'img' }
  const reach = { top: top + wire, bottom: bottom - wire }
  const chevron = (direction: 1 | -1) => `M${-r * 0.3} ${direction * r * 1.5}L0 ${direction * r * 1.78}L${r * 0.3} ${direction * r * 1.5}`
  return (
    <g data-part="source" aria-label={onChange ? 'Steady source' : `Steady source: ${formatQuantity(amps)} A`} {...control} className={onChange ? 'cursor-ns-resize touch-none select-none' : undefined}>
      <g transform={`translate(${battery.x} ${source.y})`}>
        <rect x={-r * 1.1} y={reach.top - source.y} width={r * 2.2} height={reach.bottom - reach.top} fill="transparent" />
        <circle r={r} className="fill-bench stroke-amp" strokeWidth={r * 0.08} />
        <path
          d={`M0 ${-r * 0.02}V${-r * 0.66}M${-r * 0.2} ${-r * 0.44}L0 ${-r * 0.68}L${r * 0.2} ${-r * 0.44}`}
          className="fill-none stroke-amp"
          strokeWidth={r * 0.09}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text y={r * 0.5} textAnchor="middle" fontSize={r * 0.5} className="fill-chalk font-mono font-medium" aria-hidden="true">
          {amps} A
        </text>
        {onChange &&
          ([-1, 1] as const).map((direction) => (
            <path key={direction} d={chevron(direction)} className="fill-none stroke-chalk" strokeWidth={r * 0.11} strokeLinecap="round" strokeLinejoin="round" />
          ))}
      </g>
      <rect className="focus-frame stroke-chalk" x={battery.x - r * 1.15} y={reach.top} width={r * 2.3} height={reach.bottom - reach.top} rx={8} fill="none" strokeWidth={3} />
    </g>
  )
}

const ROWS = 4
const COLUMNS = 5

/** Twenty solar cells in steady light, wired one after another between the terminals. */
export function PanelInside({ layout, current, voltage, running, outside }: InsideProps) {
  const { box, top, bottom, wire, charge } = layout
  const edge = box.x + box.width
  const panel = { x: box.x + box.width * 0.08, y: box.y + box.height * 0.1, width: box.width * 0.68, height: box.height * 0.8 }
  const right = panel.x + panel.width
  const cell = { width: panel.width / COLUMNS, height: panel.height / ROWS }
  const gap = wire * 0.35
  return (
    <g role="group" aria-label="Inside: a solar panel in steady light">
      <Wire width={wire} voltage={voltage} points={corners([right, top], [edge, top])} />
      <Wire width={wire} points={corners([right, bottom], [edge, bottom])} />
      <rect {...panel} rx={wire} className="fill-[#8d98a3]" />
      {Array.from({ length: ROWS * COLUMNS }, (_, i) => {
        const x = panel.x + (i % COLUMNS) * cell.width + gap
        const y = panel.y + Math.floor(i / COLUMNS) * cell.height + gap
        const [width, height] = [cell.width - 2 * gap, cell.height - 2 * gap]
        return (
          <g key={i}>
            <rect x={x} y={y} width={width} height={height} rx={gap} className="fill-[#1d4468]" />
            <path d={`M${x} ${y + height}L${x + width * 0.55} ${y}H${x + width * 0.8}L${x + width * 0.25} ${y + height}Z`} className="fill-[#3d719c]" opacity={0.55} />
            <path d={`M${x + width / 3} ${y}v${height}M${x + (2 * width) / 3} ${y}v${height}`} className="stroke-[#a9bccb]" strokeWidth={gap * 0.5} opacity={0.7} />
          </g>
        )
      })}
      <ChargeFlow {...charge} path={corners([right, bottom], ...outside, [right, top])} current={current} running={running} />
    </g>
  )
}
