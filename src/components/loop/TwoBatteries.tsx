import { useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import type { MissingJob } from '../../lessons/kvl/challenges'
import { formatVolts } from '../../lessons/kvl/readings'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { type Point, stackTop } from '../bench/geometry'
import { Meter } from '../bench/Meter'
import { MotionButton, Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'

const WIDE = { width: 1000, height: 720, left: 150, right: 850, top: 130, bottom: 590, mid: 360, cell: { w: 92, h: 36 }, coil: { radius: 30, perCm: 22 }, meter: 54, inset: 140, text: 20, wire: 9, charge: { radius: 5, spacing: 27, speedPerAmp: 26 } }
const TALL = { width: 400, height: 420, left: 48, right: 352, top: 62, bottom: 352, mid: 207, cell: { w: 54, h: 22 }, coil: { radius: 17, perCm: 11 }, meter: 34, inset: 78, text: 15, wire: 5, charge: { radius: 3.2, spacing: 16, speedPerAmp: 15 } }
const COIL_CM = 8
/** Only for the animation: the job gives voltages, not currents. */
const SHOWN_CURRENT = 1

const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))

/** One loop with two batteries and two coils. The lower coil's meter is broken until the student works it out. */
export function TwoBatteries({ job, solved }: { job: MissingJob; solved: boolean }) {
  const layout = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const { left, right, top, bottom, mid, cell, coil, meter, inset, text } = layout
  const centre = (left + right) / 2
  const coilX = centre - (COIL_CM * coil.perCm) / 2
  const stack = (x: number, cells: number) => ({ battery: { x, bottom: mid + (cells * cell.h) / 2, cellWidth: cell.w, cellHeight: cell.h } })
  const first = stack(left, job.first)
  const second = stack(right, job.second)
  const loop = corners([left, first.battery.bottom], [left, bottom], [right, bottom], [right, top], [left, top], [left, stackTop(first, job.first)])
  const volts = { first: job.first * CELL_VOLTAGE, second: job.second * CELL_VOLTAGE }
  const caption = { fontSize: text, className: 'fill-chalk font-medium', textAnchor: 'middle' as const, 'aria-hidden': true }
  const shared = { radius: meter, max: 12, unit: 'V' as const }

  return (
    <Stage
      layout={{ width: layout.width, height: layout.height, strip: { x: 0, y: 0, width: 0, height: 0 }, topWire: 0, rightWire: layout.width }}
      label="A loop with two batteries and two coils"
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
    >
      <Wire width={layout.wire} points={[...loop, loop[0]!]} />
      <CoilGraphic x={coilX} y={top} {...coil} woundLength={COIL_CM} liveLength={COIL_CM} glow={0} />
      <CoilGraphic x={coilX} y={bottom} {...coil} woundLength={COIL_CM} liveLength={COIL_CM} glow={0} />
      <ChargeFlow {...layout.charge} path={loop} current={SHOWN_CURRENT} running={!paused && !reducedMotion} />

      <g fill="none" className="stroke-chalk-muted" strokeWidth={layout.wire * 0.25}>
        {[
          { y: top, meterY: top + meter * 1.9 },
          { y: bottom, meterY: bottom - meter * 1.9 },
        ].map(({ y, meterY }) => (
          <path key={y} d={`M${coilX - coil.perCm * 0.6} ${y}V${meterY}H${coilX + (COIL_CM + 0.6) * coil.perCm}V${y}`} />
        ))}
        {[
          { x: left, meterX: left + inset, stack: first, cells: job.first },
          { x: right, meterX: right - inset, stack: second, cells: job.second },
        ].map(({ x, meterX, stack, cells }) => (
          <path key={x} d={`M${x} ${stackTop(stack, cells) - text * 1.8}H${meterX}V${stack.battery.bottom + text * 1.8}H${x}`} />
        ))}
      </g>

      <Battery x={left} mid={mid} layout={first} cells={job.first} text={text} />
      <Battery x={right} mid={mid} layout={second} cells={job.second} text={text} upsideDown={!job.opposing} />

      <Meter x={left + inset} y={mid} {...shared} shown={volts.first} name="First battery, plus end up" reading={formatVolts(volts.first)} />
      <Meter x={right - inset} y={mid} {...shared} shown={volts.second} name={`Second battery, plus end ${job.opposing ? 'up' : 'down'}`} reading={formatVolts(volts.second)} />
      <Meter x={centre} y={top + meter * 1.9} {...shared} shown={job.known} name="Top coil" reading={formatVolts(job.known)} />
      <Meter x={centre} y={bottom - meter * 1.9} {...shared} shown={job.answer} name="Bottom coil" reading={formatVolts(job.answer)} broken={!solved} />
      <text x={centre} y={top - coil.radius - text * 0.6} {...caption}>
        Top coil
      </text>
      <text x={centre} y={bottom + coil.radius + text * 1.4} {...caption}>
        Bottom coil
      </text>
    </Stage>
  )
}

interface BatteryProps {
  x: number
  mid: number
  layout: Parameters<typeof stackTop>[0]
  cells: number
  text: number
  upsideDown?: boolean
}

function Battery({ x, mid, layout, cells, text, upsideDown = false }: BatteryProps) {
  const { bottom, cellWidth } = layout.battery
  const top = stackTop(layout, cells)
  const [upper, lower] = upsideDown ? ['−', '+'] : ['+', '−']
  const sign = { x: x + cellWidth / 2 + text * 0.1, fontSize: text * 1.5, className: 'fill-volt font-semibold', 'aria-hidden': true }
  return (
    <g>
      <g transform={upsideDown ? `rotate(180 ${x} ${mid})` : undefined}>
        <CellStack layout={layout} cells={cells} />
      </g>
      <text {...sign} y={top - text * 0.2}>
        {upper}
      </text>
      <text {...sign} y={bottom + text * 1.2}>
        {lower}
      </text>
    </g>
  )
}
