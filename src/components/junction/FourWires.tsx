import { useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import type { Flow, MissingJob } from '../../lessons/kcl/challenges'
import { formatCurrent } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import type { Point } from '../bench/geometry'
import { Meter } from '../bench/Meter'
import { MotionButton, Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'

const WIDE = { width: 1000, height: 720, centre: { x: 500, y: 350 }, reach: { x: 460, y: 330 }, meterAt: { x: 265, y: 190 }, radius: 58, text: 20, wire: 9, charge: { radius: 5, spacing: 27, speedPerAmp: 26 } }
const TALL = { width: 400, height: 410, centre: { x: 200, y: 200 }, reach: { x: 192, y: 196 }, meterAt: { x: 132, y: 138 }, radius: 36, text: 15, wire: 5, charge: { radius: 3.2, spacing: 16, speedPerAmp: 15 } }

/** Clockwise from the left, matching the order of the job's meters. */
const SIDES = [
  { name: 'Left wire', x: -1, y: 0 },
  { name: 'Top wire', x: 0, y: -1 },
  { name: 'Right wire', x: 1, y: 0 },
  { name: 'Bottom wire', x: 0, y: 1 },
]

/** Four wires meeting at one point. The bottom meter is broken until the student works it out. */
export function FourWires({ job, solved }: { job: MissingJob; solved: boolean }) {
  const layout = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const { width, height, centre, reach, meterAt, radius, text } = layout
  const flows: (Flow | null)[] = [...job.known, solved ? job.answer : null]

  return (
    <Stage
      layout={{ width, height, strip: { x: 0, y: 0, width: 0, height: 0 }, topWire: 0, rightWire: width }}
      label="Four wires meeting at a junction"
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
    >
      {SIDES.map((side, i) => {
        const flow = flows[i]
        const point = (share: Point) => ({ x: centre.x + side.x * share.x, y: centre.y + side.y * share.y })
        const outer = point(reach)
        const at = point(meterAt)
        const arriving = flow?.direction === 'in'
        const arrow = point({ x: meterAt.x * 0.42, y: meterAt.y * 0.42 })
        const angle = (Math.atan2(side.y, side.x) * 180) / Math.PI + (arriving ? 180 : 0)
        const beside = side.x === 0
        return (
          <g key={side.name}>
            <Wire width={layout.wire} points={[outer, centre]} />
            <ChargeFlow
              {...layout.charge}
              path={arriving ? [outer, centre] : [centre, outer]}
              current={flow?.current ?? 0}
              running={!paused && !reducedMotion}
            />
            {flow && (
              <path
                d={`M${radius * 0.3} 0L${-radius * 0.22} ${-radius * 0.28}V${radius * 0.28}Z`}
                transform={`translate(${arrow.x} ${arrow.y}) rotate(${angle})`}
                className="fill-chalk stroke-bench"
                strokeWidth={radius * 0.07}
              />
            )}
            <Meter
              {...at}
              radius={radius}
              shown={flow?.current ?? 0}
              max={6}
              unit="A"
              name={flow ? `${side.name}, ${arriving ? 'arriving' : 'leaving'}` : side.name}
              reading={formatCurrent(flow?.current ?? 0)}
              broken={!flow}
            />
            <text
              x={beside ? at.x + radius + 10 : at.x}
              y={beside ? at.y + text * 0.35 : at.y - radius - text * 0.5}
              textAnchor={beside ? 'start' : 'middle'}
              fontSize={text}
              className="fill-chalk font-medium"
              aria-hidden="true"
            >
              {flow ? (arriving ? 'arriving' : 'leaving') : 'broken meter'}
            </text>
          </g>
        )
      })}
      <circle cx={centre.x} cy={centre.y} r={layout.wire * 1.5} className="fill-chalk" />
    </Stage>
  )
}
