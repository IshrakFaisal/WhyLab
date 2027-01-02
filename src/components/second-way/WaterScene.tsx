import { useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import type { SceneProps } from '../../lessons/second-way/way'
import { flowOf, twinOf, type Water } from '../../simulations/ohms-law/water'
import { formatQuantity } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt } from '../bench/geometry'
import { Meter } from '../bench/Meter'
import { Wire } from '../bench/Wire'
import { Label, line, Span } from './shared'

const WIDE = { text: 20, cm: 6.6, tank: { x: 96, width: 130, top: 42 }, tube: { y: 482, half: 12 }, jug: { width: 92, perMl: 20 }, view: { x: 330, y: 62, width: 620, height: 300 }, dot: 5 }
const TALL = { text: 13, cm: 3.5, tank: { x: 40, width: 56, top: 42 }, tube: { y: 292, half: 7 }, jug: { width: 50, perMl: 13.5 }, view: { x: 150, y: 54, width: 242, height: 168 }, dot: 3 }
const WATER = '#3f9fdc'
const DEEP = '#1f6fae'

export function WaterScene({ settings, hide, twin, tall, running }: SceneProps<Water>) {
  const l = tall ? TALL : WIDE
  const instant = useReducedMotion()
  const height = useSmoothed(settings.height, instant)
  const length = useSmoothed(settings.tube, instant)
  const flow = flowOf(settings)
  const unknown = hide === 'result'
  const filled = useSmoothed(unknown ? 0 : flow, instant)
  const { tank, tube, jug, view, text } = l
  const right = tank.x + tank.width
  const surface = tube.y - height * l.cm
  const end = right + length * l.cm
  const floor = tube.y + tube.half + text * 1.1
  const jugTop = tube.y + text * 1.7
  const jugFloor = jugTop + 6.4 * jug.perMl
  const jugX = end + text * 0.5
  const stream = 1.5 + filled * l.dot * 0.32

  return (
    <>
      {twin ? <Twin settings={settings} box={view} text={text} running={running} /> : <InsideTube box={view} text={text} flow={unknown ? 0 : flow} running={running} dot={l.dot} />}

      <g role="img" aria-label={`Tank with water ${settings.height} centimetres above a ${settings.tube} centimetre tube`}>
        {/* The tank */}
        <rect x={tank.x} y={surface} width={tank.width} height={floor - surface} fill={DEEP} />
        <rect x={tank.x} y={surface} width={tank.width} height={text * 0.5} fill={WATER} />
        <path d={`M${tank.x} ${tank.top}V${floor}H${right}V${tube.y + tube.half}M${right} ${tube.y - tube.half}V${tank.top}`} fill="none" stroke="#b9d3d6" strokeWidth={l.dot * 0.9} strokeLinecap="round" />
        <rect x={tank.x + tank.width * 0.1} y={tank.top + 8} width={tank.width * 0.07} height={floor - tank.top - 24} rx={3} fill="#fff" opacity={0.12} />
        {[10, 20, 30, 40, 50, 60].map((cm) => (
          <path key={cm} d={`M${right - text * 0.8} ${tube.y - cm * l.cm}H${right - 3}`} stroke="#b9d3d6" strokeWidth={2} opacity={0.7} />
        ))}
        {/* The tap that keeps it full */}
        <path d={`M${tank.x - text * 1.2} ${tank.top - text * 0.6}H${tank.x + tank.width * 0.4}V${tank.top + text * 0.3}`} fill="none" stroke="url(#m-brass)" strokeWidth={l.dot * 2.2} strokeLinejoin="round" />
        <path d={`M${tank.x + tank.width * 0.4} ${tank.top + text * 0.3}V${surface}`} stroke={WATER} strokeWidth={stream} />

        {/* The tube */}
        <rect x={right - 2} y={tube.y - tube.half} width={end - right + 2} height={tube.half * 2} fill={DEEP} />
        <path d={`M${right} ${tube.y - tube.half}H${end}M${right} ${tube.y + tube.half}H${end}`} stroke="#b9d3d6" strokeWidth={l.dot * 0.7} />
      </g>
      <ChargeFlow
        key={settings.tube}
        path={line([right, tube.y], [right + settings.tube * l.cm, tube.y])}
        current={unknown ? 0 : flow}
        speedPerAmp={l.dot * 10}
        spacing={l.dot * 5}
        radius={l.dot * 0.8}
        running={running}
        className="fill-[#d8f0ff] stroke-white/20"
      />

      {/* The jug, holding one minute of flow */}
      {!unknown && <path d={`M${end} ${tube.y}Q${end + jug.width * 0.45} ${tube.y} ${end + jug.width * 0.45} ${jugFloor - filled * jug.perMl}`} fill="none" stroke={WATER} strokeWidth={stream} strokeLinecap="round" />}
      <rect x={jugX} y={jugFloor - filled * jug.perMl} width={jug.width} height={filled * jug.perMl} fill={WATER} opacity={0.9} />
      <path d={`M${jugX} ${jugTop}V${jugFloor}H${jugX + jug.width}V${jugTop}`} fill="none" stroke="#b9d3d6" strokeWidth={l.dot * 0.8} strokeLinejoin="round" strokeLinecap="round" />
      {[1, 2, 3, 4, 5, 6].map((ml) => (
        <path key={ml} d={`M${jugX + jug.width - text * (ml % 2 ? 0.45 : 0.8)} ${jugFloor - ml * jug.perMl}H${jugX + jug.width - 2}`} stroke="#b9d3d6" strokeWidth={1.6} />
      ))}
      <Label x={jugX + jug.width / 2} y={jugFloor + text * 1.25} size={text} tone="I" figure>
        {unknown ? '? mL/min' : `${formatQuantity(Number(flow.toPrecision(3)))} mL/min`}
      </Label>

      <Span from={{ x: tank.x - text, y: surface }} to={{ x: tank.x - text, y: tube.y }} tone="V" />
      <g transform={`translate(${tank.x - text * 1.5} ${(surface + tube.y) / 2}) rotate(-90)`}>
        <Label x={0} y={0} size={text} tone="V" figure>
          {settings.height} cm
        </Label>
      </g>
      <Span from={{ x: right, y: tube.y + tube.half + text * 0.8 }} to={{ x: end, y: tube.y + tube.half + text * 0.8 }} tone="R" />
      <Label x={(right + end) / 2} y={tube.y + tube.half + text * 2.1} size={text} tone="R" figure>
        {settings.tube} cm
      </Label>
    </>
  )
}

interface ViewProps {
  box: { x: number; y: number; width: number; height: number }
  text: number
  running: boolean
}

const LANES = [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84]

/** A magnified stretch of the tube. Each layer moves at its true share of the middle's speed. */
function InsideTube({ box, text, flow, running, dot }: ViewProps & { flow: number; dot: number }) {
  const wall = text * 0.8
  const top = box.y + text * 1.9
  const half = (box.y + box.height - top) / 2 - wall
  const middle = top + wall + half
  return (
    <g role="img" aria-label="Inside the tube: water at the wall barely moves, and water in the middle moves fastest">
      <rect {...box} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
      <Label x={box.x + text * 0.9} y={box.y + text * 1.35} size={text} anchor="start">
        Inside the tube
      </Label>
      <rect x={box.x + 1} y={middle - half} width={box.width - 2} height={half * 2} fill={DEEP} />
      <path d={`M${box.x + 1} ${middle - half - wall / 2}h${box.width - 2}M${box.x + 1} ${middle + half + wall / 2}h${box.width - 2}`} stroke="#8fb0b5" strokeWidth={wall} opacity={0.6} />
      {LANES.map((share) => (
        <ChargeFlow
          key={share}
          path={line([box.x + text, middle + share * half], [box.x + box.width - text, middle + share * half])}
          current={flow * (1 - share * share)}
          speedPerAmp={dot * 14}
          spacing={dot * 9}
          radius={dot * 0.9}
          running={running}
          className="fill-[#d8f0ff] stroke-white/20"
        />
      ))}
    </g>
  )
}

/** A circuit with the matching numbers, moving with the same sliders. */
function Twin({ settings, box, text, running }: ViewProps & { settings: Water }) {
  const { volts, ohms } = twinOf(settings)
  const current = volts / ohms
  const r = box.height * 0.21
  const [left, right] = [box.x + r * 1.35, box.x + box.width - r * 1.35]
  const [top, bottom] = [box.y + text * 3.3, box.y + box.height - text * 1.3]
  const perOhm = (right - left) / 15
  const start = (left + right) / 2 - (ohms * perOhm) / 2
  const wire = text * 0.36
  return (
    <g>
      <rect {...box} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
      <Label x={box.x + text * 0.9} y={box.y + text * 1.35} size={text} anchor="start">
        The same pattern in a circuit
      </Label>
      <Wire width={wire} voltage={volts} points={line([left, (top + bottom) / 2], [left, top], [start, top])} />
      <Wire width={wire} points={line([start + ohms * perOhm, top], [right, top], [right, bottom], [left, bottom], [left, (top + bottom) / 2])} />
      <CoilGraphic x={start} y={top} radius={text * 0.95} perCm={perOhm} woundLength={ohms} liveLength={ohms} glow={glowAt(current)} />
      <ChargeFlow path={line([left, bottom], [right, bottom], [right, top], [left, top], [left, bottom])} current={current} speedPerAmp={text * 1.6} spacing={text * 1.4} radius={text * 0.2} running={running} />
      <Label x={(left + right) / 2} y={top + text * 2.4} size={text} tone="R" figure>
        {formatQuantity(ohms)} Ω
      </Label>
      <Meter x={left} y={(top + bottom) / 2 + text * 0.3} radius={r} max={12} unit="V" shown={volts} name="Supply" reading={formatQuantity(volts)} />
      <Meter x={right} y={(top + bottom) / 2 + text * 0.3} radius={r} max={6} unit="A" shown={current} name="Current" reading={formatQuantity(Number(current.toPrecision(3)))} />
    </g>
  )
}
