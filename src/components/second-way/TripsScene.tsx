import { useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import type { SceneProps } from '../../lessons/second-way/way'
import { junctionOf, middleOf, type Trips } from '../../simulations/kcl/trips'
import { formatQuantity } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { Meter } from '../bench/Meter'
import { Wire } from '../bench/Wire'
import { Label, line } from './shared'

const WIDE = { text: 20, x: [110, 500, 890], top: 92, bottom: 432, meter: 58, wire: 9, lane: 15, dot: 5.5, speed: 46, ledger: { x: 60, y: 500, width: 880, height: 176 } }
const TALL = { text: 13, x: [48, 200, 352], top: 62, bottom: 250, meter: 35, wire: 5, lane: 9, dot: 3.4, speed: 27, ledger: { x: 6, y: 300, width: 388, height: 144 } }
const WIRES = [
  { key: 'left', name: 'Left wire' },
  { key: 'middle', name: 'Middle wire' },
  { key: 'right', name: 'Right wire' },
] as const
const LEFT_DOTS = 'fill-amp stroke-amp/35'
const RIGHT_DOTS = 'fill-bench stroke-chalk'

export function TripsScene({ settings, hide, tall, running }: SceneProps<Trips>) {
  const l = tall ? TALL : WIDE
  const { x, top, bottom, text, lane } = l
  const [a, b, c] = x as [number, number, number]
  const middle = middleOf(settings)
  const unknown = hide !== false
  const instant = useReducedMotion()
  const needles = [useSmoothed(Math.abs(settings.left), instant), useSmoothed(Math.abs(middle), instant), useSmoothed(Math.abs(settings.right), instant)]
  const centre = (top + bottom) / 2
  // Upwards on the left is clockwise; downwards in the middle is clockwise for the left trip.
  const flows = { left: settings.left, middle, right: settings.right }
  const down = { left: flows.left < 0, middle: flows.middle > 0, right: flows.right > 0 }

  const lap = (from: number, to: number) => line([from, bottom], [from, top], [to, top], [to, bottom], [from, bottom])
  const lapLength = (from: number, to: number) => 2 * (to - from + bottom - top)
  const trips = [
    { amps: settings.left, from: a + lane, to: b - lane, dots: LEFT_DOTS, name: 'Left trip' },
    { amps: settings.right, from: b + lane, to: c - lane, dots: RIGHT_DOTS, name: 'Right trip' },
  ]
  return (
    <>
      <Wire width={l.wire} points={line([b, top], [a, top], [a, bottom], [b, bottom])} />
      <Wire width={l.wire} points={line([b, top], [c, top], [c, bottom], [b, bottom])} />
      <Wire width={l.wire} points={line([b, top], [b, bottom])} />
      {[top, bottom].map((y) => (
        <circle key={y} cx={b} cy={y} r={l.wire * 1.25} fill="url(#m-brass)" className="stroke-bench" strokeWidth={2} />
      ))}

      {trips.map(({ amps, from, to, dots, name }) => {
        // Lanes inside the wire's corners, so both trips can be seen side by side on the shared wire.
        const length = lapLength(from, to) - 4 * lane
        const path = lap(from, to).map((p) => ({ x: p.x, y: p.y === top ? top + lane : bottom - lane }))
        return (
          <g key={name}>
            {amps !== 0 && <ChargeFlow path={path} current={amps} speedPerAmp={l.speed} spacing={length / Math.round(length / (l.dot * 5)) - 0.001} radius={l.dot} running={running} className={dots} />}
            <Label x={(from + to) / 2} y={centre - text * 0.2} size={text}>
              {name}
            </Label>
            <Label x={(from + to) / 2} y={centre + text * 1.25} size={text * 1.25} tone="I" figure>
              {formatQuantity(Math.abs(amps))} A
            </Label>
            <Turn x={(from + to) / 2} y={centre} r={text * 3.3} amps={amps} width={text * 0.16} />
          </g>
        )
      })}

      {WIRES.map(({ key, name }, i) => {
        const shared = key === 'middle' && unknown
        const amps = flows[key]
        return (
          <g key={key}>
            <Meter x={x[i]!} y={centre} radius={l.meter} max={6} unit="A" shown={needles[i]!} name={name} reading={formatQuantity(Math.abs(amps))} broken={shared} />
            {!shared && amps !== 0 && <path transform={`translate(${x[i]} ${centre + (down[key] ? 1 : -1) * l.meter * 1.4}) rotate(${down[key] ? 90 : -90})`} d={`M${-text * 0.5} ${-text * 0.55}L${text * 0.5} 0L${-text * 0.5} ${text * 0.55}Z`} className="fill-amp stroke-bench" strokeWidth={2} />}
          </g>
        )
      })}
      <Ledger box={l.ledger} text={text} trips={settings} unknown={unknown} />
    </>
  )
}

/** A curved arrow showing which way a trip runs. */
function Turn({ x, y, r, amps, width }: { x: number; y: number; r: number; amps: number; width: number }) {
  if (amps === 0) return null
  const head = width * 3
  return (
    <g transform={`translate(${x} ${y}) scale(${amps > 0 ? 1 : -1} 1)`} className="stroke-chalk-muted" fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${-r * 0.87} ${-r * 0.5}A${r} ${r} 0 0 1 ${r * 0.87} ${-r * 0.5}`} />
      <path d={`M${r * 0.87 - head * 1.3} ${-r * 0.5 - head * 0.2}L${r * 0.87} ${-r * 0.5}L${r * 0.87 + head * 0.25} ${-r * 0.5 - head * 1.3}`} />
    </g>
  )
}

const MAX = 6

/** What arrives at the top junction above what leaves it. The two bars are always the same length. */
function Ledger({ box, text, trips, unknown }: { box: { x: number; y: number; width: number; height: number }; text: number; trips: Trips; unknown: boolean }) {
  const { into, out } = junctionOf(trips)
  const total = (list: typeof into) => list.reduce((sum, { amps }) => sum + amps, 0)
  const start = box.x + text * 3.6
  const unit = (box.width - text * 4.6) / MAX
  const rows = [
    { name: 'In', parts: into, y: box.y + box.height * 0.27 },
    { name: 'Out', parts: out, y: box.y + box.height * 0.63 },
  ]
  const thick = box.height * 0.27
  return (
    <g role="img" aria-label={unknown ? 'Top junction: not shown yet' : `Top junction: ${formatQuantity(total(into))} amperes in, ${formatQuantity(total(out))} amperes out`}>
      <rect {...box} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
      <Label x={box.x + text * 0.8} y={box.y + text * 1.35} size={text} anchor="start">
        At the top junction
      </Label>
      {rows.map(({ name, parts, y }) => {
        let at = start
        return (
          <g key={name}>
            <Label x={start - text * 0.5} y={y + thick * 0.5 + text * 0.35} size={text} anchor="end">
              {name}
            </Label>
            {unknown && <rect x={start} y={y} width={unit * 2} height={thick} rx={4} fill="none" className="stroke-bench-line" strokeWidth={2} strokeDasharray="6 6" />}
            {!unknown && total(parts) === 0 && (
              <Label x={start} y={y + thick * 0.5 + text * 0.35} size={text} tone="quiet" anchor="start">
                nothing
              </Label>
            )}
            {!unknown &&
              parts.map(({ wire, amps }) => {
                const from = at
                at += amps * unit
                const room = amps * unit
                const figure = `${formatQuantity(amps)} A`
                const words = `${wire} ${figure}`
                return (
                  <g key={wire}>
                    <rect x={from} y={y} width={room - 3} height={thick} rx={4} className={name === 'In' ? 'fill-amp' : 'fill-[#b9e0fb]'} />
                    <text x={from + room / 2 - 1.5} y={y + thick * 0.5 + text * 0.33} fontSize={text * 0.9} textAnchor="middle" className="fill-bench font-semibold">
                      {room > words.length * text * 0.52 ? words : figure.length * text * 0.52 < room ? figure : ''}
                    </text>
                  </g>
                )
              })}
          </g>
        )
      })}
    </g>
  )
}
