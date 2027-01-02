import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Crash } from '../../engine/mechanics/collision'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { filmOf } from '../../simulations/momentum/crashes'
import { formatReading } from '../../utils/format'
import { Stage } from '../bench/Stage'

/** ready: waiting at the start. contact: held still at the moment they touch. */
export type Phase = 'ready' | 'moving' | 'contact' | 'done'

/** Sizes in the drawing's own units, for wide and narrow screens. */
export interface TrackSize {
  tall: boolean
  width: number
  metre: number
  body: number
  bumper: number
  rail: number
  kilo: number
  arrow: number
  text: number
  /** Smaller text, for scales and bars. */
  small: number
}
const WIDE: TrackSize = { tall: false, width: 1000, metre: 102, body: 140, bumper: 30, rail: 342, kilo: 42, arrow: 26, text: 30, small: 23 }
const TALL: TrackSize = { tall: true, width: 400, metre: 40, body: 58, bumper: 12, rail: 164, kilo: 19, arrow: 10, text: 15.5, small: 14 }

interface Props {
  crash: Crash
  phase: Phase
  /** Called once a running crash is over. */
  onSettle?: () => void
  friction?: number
  /** Hides cart 2's mass, for students to work out. */
  mystery?: boolean
  /** Equal and opposite arrows where the carts touch. */
  pushes?: boolean
  caption?: ReactNode
  /** Extra drawing under the track, with the room it needs. */
  foot?: { height: (size: TrackSize) => number; draw: (size: TrackSize) => ReactNode }
  /** Room under the drawing for controls, in rem. */
  below?: number
  children?: ReactNode
}

const CAPTION = 'Speeds and distances are true to scale. The bumper and the carts’ shapes are only for show.'

/** Two gliders on a level track. Positions come from the exact model at every frame. */
export function Track({ crash, phase, onSettle, friction = 0, mystery = false, pushes = false, caption = CAPTION, foot, below = 0, children }: Props) {
  const l = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const film = filmOf(crash, friction)
  const time = useFilm(film, phase, onSettle)
  const now = film.at(time)
  const middle = l.width / 2
  const floor = l.rail + l.body * 0.2 + l.small * 2.4
  const height = floor + (foot?.height(l) ?? 0)
  const together = crash.e === 0 && time >= film.contact
  const flash = phase === 'moving' ? Math.max(0, 1 - Math.abs(time - film.contact - 0.1) / 0.1) : 0
  const edge = (x: number) => Math.min(l.width - l.body * 0.7, Math.max(l.body * 0.7, x))

  const carts = [
    { cart: 1 as const, x: middle + now.x1 * l.metre - l.bumper - l.body / 2, mass: crash.m1, v: now.v1, steel: 'url(#m-brass)' },
    { cart: 2 as const, x: middle + now.x2 * l.metre + l.body / 2, mass: crash.m2, v: now.v2, steel: 'url(#m-round-tube)' },
  ]
  const wheel = l.body * 0.115
  const deck = l.rail - l.body * 0.4
  return (
    <div className="on-bench">
      <Stage layout={{ width: l.width, height, strip: { x: 0, y: 0, width: l.width, height: 0 }, topWire: 0, rightWire: l.width }} label="Two carts on a level track" caption={caption} below={below}>
        <Rail l={l} rough={friction > 0} />

        {/* Spring or putty on the front of cart 1 */}
        <g transform={`translate(${carts[0]!.x + l.body / 2} ${deck})`}>
          {crash.e > 0 ? (
            <path d={`M0 0${[0.2, 0.4, 0.6, 0.8].map((t, i) => `L${l.bumper * t} ${(i % 2 ? 1 : -1) * l.body * 0.1}`).join('')}L${l.bumper} 0`} className="fill-none stroke-chalk" strokeWidth={l.body * 0.03} strokeLinejoin="round" opacity={0.35 + 0.65 * crash.e} />
          ) : (
            <ellipse cx={l.bumper * 0.5} rx={l.bumper * 0.62} ry={l.body * (together ? 0.17 : 0.13)} fill="#a8b9a0" stroke="#07171a" strokeWidth={1.5} />
          )}
        </g>

        {carts.map(({ cart, x, mass, v, steel }) => {
          const hidden = mystery && cart === 2
          const load = (hidden ? 2.5 : mass) * l.kilo
          const speed = Math.abs(v) < 5e-4 ? 0 : v
          const motion = speed ? `moving ${speed > 0 ? 'right' : 'left'} at ${formatReading(Math.abs(speed))} metres per second` : 'standing still'
          return (
            <g key={cart} role="img" aria-label={`Cart ${cart}: ${hidden ? 'unknown mass' : `${formatReading(mass)} kilograms`}, ${motion}`}>
              <g aria-hidden="true">
                <rect x={x - l.body * 0.36} y={deck - l.body * 0.16 - load} width={l.body * 0.72} height={load + 2} rx={l.body * 0.05} fill={hidden ? '#1d4148' : 'url(#m-steel)'} stroke={hidden ? '#aec4c6' : '#07171a'} strokeWidth={2} strokeDasharray={hidden ? '6 5' : undefined} />
                {!hidden &&
                  Array.from({ length: Math.ceil(mass * 2) - 1 }, (_, i) => (
                    <path key={i} d={`M${x - l.body * 0.36} ${deck - l.body * 0.16 - ((i + 1) * l.kilo) / 2}h${l.body * 0.72}`} stroke="#07171a" strokeWidth={i % 2 ? 2 : 0.8} />
                  ))}
                {[-0.28, 0.28].map((side) => (
                  <g key={side} transform={`translate(${x + side * l.body} ${l.rail - wheel}) rotate(${((side < 0 ? 0 : 60) + ((cart === 1 ? now.x1 : now.x2) * l.metre * 180) / (Math.PI * wheel)) % 360})`}>
                    <circle r={wheel} fill="url(#m-steel)" stroke="#07171a" strokeWidth={2} />
                    <path d={`M${-wheel * 0.7} 0H${wheel * 0.7}M0 ${-wheel * 0.7}V${wheel * 0.7}`} stroke="#07171a" strokeWidth={1.5} />
                  </g>
                ))}
                <path d={`M${x - l.body / 2} ${deck + l.body * 0.16}v${-l.body * 0.24}q0 ${-l.body * 0.08} ${l.body * 0.08} ${-l.body * 0.08}h${l.body * 0.84}q${l.body * 0.08} 0 ${l.body * 0.08} ${l.body * 0.08}v${l.body * 0.24}l${-l.body * 0.1} ${l.body * 0.12}h${-l.body * 0.8}Z`} fill={steel} stroke="#07171a" strokeWidth={2} />
                <text x={x} y={deck + l.text * 0.42} textAnchor="middle" fontSize={l.text} className="fill-bench font-extrabold">
                  {hidden ? '?' : `${formatReading(mass)} kg`}
                </text>
                {!pushes && <Speed x={edge(x)} y={deck - l.body * 0.16 - load - l.text * 0.9} v={speed} l={l} />}
              </g>
            </g>
          )
        })}

        {flash > 0 && <circle cx={middle - l.bumper / 2} cy={deck} r={l.body * (0.3 + 0.25 * (1 - flash))} className="fill-none stroke-volt" strokeWidth={l.body * 0.05 * flash} />}
        {pushes && <Pushes x={middle - l.bumper / 2} y={deck} l={l} />}
        {foot && <g transform={`translate(0 ${floor})`}>{foot.draw(l)}</g>}
      </Stage>
      {children}
    </div>
  )
}

/** Runs the film in real time while a crash is moving. */
function useFilm(film: { contact: number; end: number }, phase: Phase, onSettle?: () => void): number {
  const instant = useReducedMotion()
  const [time, setTime] = useState(0)
  const clock = useRef(0)
  const moving = phase === 'moving'

  useEffect(() => {
    clock.current = 0
    setTime(0)
    if (moving && instant) onSettle?.()
    // Restarts only when a new run begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving, instant])

  useAnimationLoop((seconds) => {
    clock.current = Math.min(film.end, clock.current + seconds)
    setTime(clock.current)
    if (clock.current >= film.end) onSettle?.()
  }, moving && !instant)

  return phase === 'ready' ? 0 : phase === 'contact' ? film.contact : phase === 'done' ? film.end : time
}

function Rail({ l, rough }: { l: TrackSize; rough: boolean }) {
  const thick = l.body * 0.13
  const ticks = Array.from({ length: 13 }, (_, i) => l.width / 2 + (i - 6) * l.metre * 0.5)
  const scaleY = l.rail + thick + l.small * 1.35
  return (
    <g aria-hidden="true">
      <rect x={l.width * 0.01} y={l.rail} width={l.width * 0.98} height={thick} rx={thick * 0.25} fill="url(#m-steel)" stroke="#07171a" strokeWidth={1.5} />
      {rough && <path d={`M${l.width * 0.015} ${l.rail + 2}H${l.width * 0.985}`} className="stroke-ember" strokeWidth={l.body * 0.07} strokeDasharray={`${l.body * 0.05} ${l.body * 0.045}`} />}
      {ticks.map((x, i) => (
        <path key={x} d={`M${x} ${l.rail + thick}v${i % 2 ? l.small * 0.25 : l.small * 0.42}`} className="stroke-chalk-muted" strokeWidth={1.5} />
      ))}
      <path d={`M${l.width / 2} ${scaleY}h${l.metre}m0 ${-l.small * 0.2}v${l.small * 0.4}M${l.width / 2} ${scaleY - l.small * 0.2}v${l.small * 0.4}`} className="fill-none stroke-chalk-muted" strokeWidth={1.5} />
      <text x={l.width / 2 + l.metre + l.small * 0.5} y={scaleY + l.small * 0.3} fontSize={l.small * 0.9} className="fill-chalk-muted font-medium">
        1 m
      </text>
    </g>
  )
}

/** An arrow as long as the speed, with the signed figure above it. */
function Speed({ x, y, v, l }: { x: number; y: number; v: number; l: TrackSize }) {
  const length = v * l.arrow
  const head = Math.sign(v) * Math.min(Math.abs(length), l.text * 0.55)
  const reading = `${formatReading(v)} m/s`
  // A cart at the end of the track would push a wide label out of the picture, and its minus sign with it.
  const inside = (half: number) => Math.min(Math.max(x, half), l.width - half)
  const from = inside(Math.abs(length) / 2 + l.text * 0.2) - length / 2
  return (
    <>
      <text x={inside(reading.length * l.text * 0.31)} y={y - l.text * 0.7} textAnchor="middle" fontSize={l.text} className={`font-mono font-semibold ${v ? 'fill-amp' : 'fill-chalk-muted'}`}>
        {reading}
      </text>
      {/* Too short an arrow is only a blot, and the figure already says it. */}
      {Math.abs(length) > l.text * 0.25 && (
        <path
          d={`M${from} ${y}H${from + length - head * 0.6}M${from + length - head} ${y - l.text * 0.35}L${from + length} ${y}L${from + length - head} ${y + l.text * 0.35}`}
          className="fill-none stroke-amp"
          strokeWidth={l.text * 0.2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </>
  )
}

/** The same force on each cart, in opposite directions. */
function Pushes({ x, y, l }: { x: number; y: number; l: TrackSize }) {
  const length = l.body * 1.25
  const top = y - l.body * 1.2
  const arrow = (way: 1 | -1) => {
    const from = x + way * l.body * 0.12
    const to = from + way * length
    return `M${from} ${top}H${to - way * l.text * 0.4}M${to - way * l.text * 0.7} ${top - l.text * 0.45}L${to} ${top}L${to - way * l.text * 0.7} ${top + l.text * 0.45}`
  }
  return (
    <g role="img" aria-label="The push on cart 1, to the left, is as large as the push on cart 2, to the right">
      <path d={`${arrow(-1)}${arrow(1)}`} className="fill-none stroke-ember" strokeWidth={l.text * 0.28} strokeLinecap="round" strokeLinejoin="round" />
      <g className="fill-chalk font-semibold" fontSize={l.text} textAnchor="middle" aria-hidden="true">
        <text x={x - length * 0.62} y={top - l.text * 0.9}>
          push on 1
        </text>
        <text x={x + length * 0.62} y={top - l.text * 0.9}>
          push on 2
        </text>
      </g>
    </g>
  )
}
