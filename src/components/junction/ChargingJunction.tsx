import { useId, useState } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { CHARGING, CHARGING_TIME, chargingAt } from '../../simulations/kcl/junction'
import { MAX_CELLS } from '../../simulations/ohms-law/bench'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt, type Point, stackTop } from '../bench/geometry'
import { Meter } from '../bench/Meter'
import { Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'

const WIDE = {
  width: 1000, height: 640, battery: { x: 84, bottom: 440, cellWidth: 84, cellHeight: 38 }, top: 76, line: 250, left: 190, right: 956, bottom: 500,
  coil: { radius: 28, perCm: 15 }, before: 214, in: 366, node: 490, out: 614, after: 712, store: 352, plates: 440, plateWidth: 190, lower: 578,
  radius: 50, text: 19, wire: 8, dot: 4.5, charge: { radius: 4.5, spacing: 26, speedPerAmp: 36 },
}
const TALL = {
  width: 400, height: 420, battery: { x: 34, bottom: 290, cellWidth: 48, cellHeight: 23 }, top: 62, line: 160, left: 78, right: 390, bottom: 326,
  coil: { radius: 17, perCm: 5.6 }, before: 88, in: 148, node: 204, out: 260, after: 304, store: 224, plates: 290, plateWidth: 104, lower: 384,
  radius: 30, text: 14, wire: 5, dot: 3, charge: { radius: 3, spacing: 16, speedPerAmp: 20 },
}
const DOTS = 24

interface Props {
  seconds: number
  onSeconds: (seconds: number) => void
}

/** A junction that can store charge, because a capacitor is attached to it. Time runs, or is dragged. */
export function ChargingJunction({ seconds, onSeconds }: Props) {
  const layout = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const reducedMotion = useReducedMotion()
  const [playing, setPlaying] = useState(false)
  const id = useId()
  const { arriving, leaving, storing, charge } = chargingAt(seconds)
  const { battery, line, node, wire, text, radius, plates, plateWidth } = layout
  const gap = radius * 0.5
  const supply = CHARGING.supply

  useAnimationLoop((elapsed) => {
    const next = Math.min(CHARGING_TIME, seconds + elapsed)
    onSeconds(next)
    if (next >= CHARGING_TIME) setPlaying(false)
  }, playing)

  function press() {
    if (!playing && seconds >= CHARGING_TIME) onSeconds(0)
    setPlaying(!playing)
  }

  const flow = { ...layout.charge, running: playing && !reducedMotion }
  const settledCharge = chargingAt(1000).charge
  const stored = Math.round((DOTS * charge) / settledCharge)
  const afterEnd = layout.after + CHARGING.after * layout.coil.perCm
  const label = { fontSize: text, className: 'fill-chalk font-medium', textAnchor: 'middle' as const, 'aria-hidden': true }
  const meter = { radius, max: 4, unit: 'A' as const }

  return (
    <div className="on-bench">
      <Stage
        layout={{ width: layout.width, height: layout.height, strip: { x: 0, y: 0, width: 0, height: 0 }, topWire: layout.top, rightWire: layout.right }}
        label="A junction with a capacitor attached"
      >
        <Wire width={wire} points={corners([battery.x, battery.bottom], [battery.x, layout.bottom], [layout.left, layout.bottom], [layout.left, line], [afterEnd, line])} />
        <Wire width={wire} voltage={supply} points={corners([afterEnd, line], [layout.right, line], [layout.right, layout.top], [battery.x, layout.top], [battery.x, stackTop(layout, MAX_CELLS)])} />
        <Wire width={wire} points={corners([node, line], [node, plates])} />
        <Wire width={wire} voltage={supply} points={corners([node, plates + gap], [node, layout.lower], [layout.right, layout.lower], [layout.right, line])} />

        <CoilGraphic x={layout.before} y={line} {...layout.coil} woundLength={CHARGING.before} liveLength={CHARGING.before} glow={glowAt(arriving)} />
        <CoilGraphic x={layout.after} y={line} {...layout.coil} woundLength={CHARGING.after} liveLength={CHARGING.after} glow={glowAt(leaving)} />

        <ChargeFlow {...flow} current={arriving} path={corners([battery.x, battery.bottom], [battery.x, layout.bottom], [layout.left, layout.bottom], [layout.left, line], [node, line])} />
        <ChargeFlow {...flow} current={leaving} path={corners([node, line], [layout.right, line])} />
        <ChargeFlow {...flow} current={storing} path={corners([node, line], [node, plates])} />
        <ChargeFlow {...flow} current={storing} path={corners([node, plates + gap], [node, layout.lower], [layout.right, layout.lower], [layout.right, line])} />
        <ChargeFlow {...flow} current={arriving} path={corners([layout.right, line], [layout.right, layout.top], [battery.x, layout.top], [battery.x, stackTop(layout, MAX_CELLS)])} />

        {/* The capacitor: extra electrons crowd one plate and leave the other short. */}
        <g aria-hidden="true">
          <rect x={node - plateWidth / 2} y={plates - wire} width={plateWidth} height={wire} rx={2} fill="#9aa6b1" />
          <rect x={node - plateWidth / 2} y={plates + gap} width={plateWidth} height={wire} rx={2} fill="#9aa6b1" />
          {Array.from({ length: stored }, (_, i) => {
            const x = node - plateWidth / 2 + ((fillOrder(i) + 0.5) * plateWidth) / DOTS
            return (
              <g key={i}>
                <circle cx={x} cy={plates + layout.dot + 2} r={layout.dot} className="fill-amp" />
                <path d={`M${x - layout.dot} ${plates + gap + wire + layout.dot + 4}h${layout.dot * 2}m${-layout.dot} ${-layout.dot}v${layout.dot * 2}`} className="stroke-volt" strokeWidth={1.5} />
              </g>
            )
          })}
        </g>
        <circle cx={node} cy={line} r={wire * 1.1} className="fill-chalk" />

        <CellStack layout={layout} cells={MAX_CELLS} />
        <Meter x={layout.in} y={line} {...meter} shown={arriving} name="Arriving" reading={arriving.toFixed(2)} />
        <Meter x={layout.out} y={line} {...meter} shown={leaving} name="Leaving" reading={leaving.toFixed(2)} />
        <Meter x={node} y={layout.store} {...meter} radius={radius * 0.9} shown={storing} name="Into the capacitor" reading={(Number(arriving.toFixed(2)) - Number(leaving.toFixed(2))).toFixed(2)} />
        <text x={layout.in} y={line - radius - text * 0.5} {...label}>
          Arriving
        </text>
        <text x={layout.out} y={line - radius - text * 0.5} {...label}>
          Leaving
        </text>
        <text x={node + radius + 6} y={layout.store + text * 0.35} {...label} textAnchor="start">
          Being stored
        </text>
        <text x={node + plateWidth / 2 + 10} y={plates + gap / 2 + text * 0.35} {...label} className="fill-chalk-muted" textAnchor="start">
          capacitor
        </text>
      </Stage>
      <div className="mx-auto mt-2 flex max-w-2xl items-center gap-4 px-2 text-chalk">
        <button type="button" onClick={press} className="min-h-11 min-w-24 rounded-md bg-chalk px-4 font-semibold text-bench">
          {playing ? 'Pause' : seconds >= CHARGING_TIME ? 'Replay' : 'Play'}
        </button>
        <label htmlFor={id} className="sr-only">
          Time since the battery was connected
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={CHARGING_TIME}
          step={0.1}
          value={seconds}
          aria-valuetext={`${seconds.toFixed(1)} seconds`}
          onChange={(event) => {
            setPlaying(false)
            onSeconds(Number(event.target.value))
          }}
          className="h-11 min-w-0 grow cursor-pointer accent-amp"
        />
        <output htmlFor={id} className="w-14 text-right font-mono">
          {seconds.toFixed(1)} s
        </output>
      </div>
    </div>
  )
}

/** Fills the plate evenly from the middle outwards. */
const fillOrder = (i: number) => (i % 2 ? DOTS / 2 - (i + 1) / 2 : DOTS / 2 + i / 2)

const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))
