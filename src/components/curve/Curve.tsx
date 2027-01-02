import { type PointerEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { type Curve as Shape } from '../../engine/numerical-methods/newton'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { crossings, curveOf, DECIMALS, decimalsRight, formulaOf, nearest, runFrom, type Start, type Window, windowOf } from '../../simulations/newton-raphson/curves'
import { formatReading } from '../../utils/format'
import { pointerAt } from '../bench/geometry'
import { Stage } from '../bench/Stage'

/** Sizes in the drawing's own units, for wide and narrow screens. */
const WIDE = { width: 1000, height: 590, left: 14, right: 986, top: 96, bottom: 578, text: 25, small: 20, bead: 14, tube: 9 }
const TALL = { width: 400, height: 410, left: 6, right: 394, top: 58, bottom: 402, text: 15.5, small: 13.5, bead: 9, tube: 5.5 }
type Size = typeof WIDE

const TRAVEL_SECONDS = 0.75

interface Props {
  at: Start
  /** Lines followed so far. */
  rounds: number
  /** Shows the guess on a counter, with its right digits lit. */
  counter?: boolean
  /** Where a student's formula says the line lands. */
  claim?: number | null
  /** Draws the height, the run and the line as one triangle. The run can carry its formula. */
  triangle?: 'run' | 'step'
  /** Hides the numbers for height and slope. */
  quiet?: boolean
  /** Magnifies the picture round the point of contact. */
  zoom?: number
  view?: Window
  /** Lets the start be dragged along the rail. */
  onStart?: (start: number) => void
  range?: { min: number; max: number; step: number }
  caption?: ReactNode
  below?: number
  children?: ReactNode
}

const CAPTION = 'The curve, its slope and every landing point are calculated exactly. Heights and widths have different scales.'
export const COUNTER_CAPTION = 'Underlined digits on the counter are already right. A slower method that only halves gaps checks them.'

/** A curve bent from brass rod over a rail at height zero. A straight rod touches the curve and leads down to the rail. */
export function Curve({ at, rounds, counter = false, claim = null, triangle, quiet = false, zoom = 1, view, onStart, range, caption, below = 0, children }: Props) {
  const l = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const clip = useId()
  const { spec, start } = at
  const shape = curveOf(spec)
  const { guesses, outcome } = runFrom(at)
  const last = Math.min(rounds, guesses.length - 1)
  const travel = useTravel(last, `${spec.kind} ${spec.c} ${start}`)
  /** The round on show. While the bead rolls down, it is still on the one before. */
  const shown = travel < 1 ? last - 1 : last
  const guess = guesses[shown]!
  const height = shape.f(guess)
  const slope = shape.slope(guess)
  const plain = view ?? windowOf(spec)
  const shot = zoom > 1 ? closeUp(plain, guess, height, zoom) : plain
  const scale = scaleOf(shot, l)
  const { x: toX, y: toY } = scale
  const rail = toY(0)
  const railThick = l.tube * 1.3

  const contact = (x: number) => ({ x: toX(x), y: toY(shape.f(x)) })
  const landed = (x: number) => ({ x: toX(x), y: rail })
  const here = contact(guess)
  const between = (from: Dot, to: Dot, t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t })
  const rolling = travel < 1 ? between(here, landed(guesses[last]!), travel) : null
  const outside = guess < shot.x[0] || guess > shot.x[1]
  const beadX = Math.min(l.right - l.bead * 1.6, Math.max(l.left + l.bead * 1.6, toX(guess)))
  const grab = useRef(0)
  const held = useRef(false)
  const side = slope < 0 ? -1 : 1
  const flat = outcome === 'flat' && shown === guesses.length - 1
  // The guess's label stands on the side of the rail that the curve leaves free.
  const labelY = height < 0 ? rail - l.bead * 1.5 - l.text * 0.45 : rail + railThick + l.small * 1.35 + l.text * 1.35
  const gap = Math.abs(here.y - rail)
  const heightText = `${triangle ? 'f =' : 'height'} ${formatReading(height)}`
  const slopeText = `${triangle ? 's =' : 'slope'} ${formatReading(slope)}`

  const drag = onStart &&
    range && {
      onPointerDown: (event: PointerEvent<SVGGElement>) => {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        held.current = true
        grab.current = pointerAt(event).x - toX(guess)
      },
      onPointerMove: (event: PointerEvent<SVGGElement>) => {
        if (!held.current) return
        const value = Math.round(scale.back(pointerAt(event).x - grab.current) / range.step) * range.step
        onStart(Number(Math.min(range.max, Math.max(range.min, value)).toFixed(4)))
      },
      onPointerUp: () => (held.current = false),
      onPointerCancel: () => (held.current = false),
    }

  const said = `Curve ${formulaOf(spec)}. ${rounds ? `After ${last} ${last === 1 ? 'line' : 'lines'}, the` : 'The'} guess is ${formatReading(guesses[last]!)}${
    quiet ? '' : `, where the height is ${formatReading(shape.f(guesses[last]!))} and the slope is ${formatReading(shape.slope(guesses[last]!))}`
  }`
  return (
    <div className="on-bench">
      <Stage
        layout={{ width: l.width, height: l.height, strip: { x: 0, y: 0, width: l.width, height: 0 }, topWire: 0, rightWire: l.width }}
        label="A curve over a rail at height zero"
        caption={caption ?? (counter ? COUNTER_CAPTION : CAPTION)}
        below={below}
      >
        <clipPath id={clip}>
          <rect x={l.left} y={l.top} width={l.right - l.left} height={l.bottom - l.top} rx={l.tube} />
        </clipPath>
        <g role="img" aria-label={said}>
          <g aria-hidden="true">
            <Paper l={l} shot={shot} scale={scale} />
            <g clipPath={`url(#${clip})`}>
              <Rod shape={shape} shot={shot} scale={scale} thick={l.tube} />
              {guesses.slice(0, shown).map((from, i) => (
                <StraightRod key={i} from={contact(from)} to={landed(guesses[i + 1]!)} thick={l.tube * 0.55} faint={i < shown - 1} long={l.width * 0.05} />
              ))}
              {rolling && <StraightRod from={here} to={rolling} thick={l.tube * 0.55} long={l.width * 0.05} />}
              {(triangle || flat) && !rolling && <StraightRod from={here} to={flat ? { x: here.x + 1, y: here.y } : landed(guess - height / slope)} thick={l.tube * 0.55} long={flat ? l.width : l.width * 0.05} />}
              {gap > 1 && <path d={`M${here.x} ${here.y}V${rail}`} className="stroke-volt" strokeWidth={l.tube * 0.42} strokeDasharray={`${l.tube * 1.1} ${l.tube * 0.7}`} />}
              {!rolling && !triangle && !flat && <Touch at={here} slope={slope} scale={scale} length={l.width * 0.085} thick={l.tube * 0.55} />}
              {!outside && <circle cx={here.x} cy={here.y} r={l.tube * 0.85} className="fill-ohm stroke-bench" strokeWidth={2} />}
            </g>

            {/* The middle of the top edge is free on every curve. Zoomed in, the curve runs through it. */}
            <Tag l={l} x={zoom > 1 ? l.left + l.text * 4 : l.width / 2} y={l.top + l.text * 1.5} className="fill-[#f7d99a] font-sans">
              {formulaOf(spec)}
            </Tag>

            {/* The rail at height zero */}
            {rail > l.top && rail < l.bottom && <Rail l={l} y={rail} thick={railThick} shot={shot} scale={scale} />}

            {triangle && slope !== 0 && <Run l={l} from={toX(guess)} to={toX(guess - height / slope)} y={rail} below={height > 0} label={triangle === 'step' ? `f ÷ s = ${formatReading(height / slope)}` : 'run'} />}
            {!quiet && !outside && !rolling && gap > l.text * 2.4 && (
              <Tag l={l} {...besides(l, here.x, side, heightText)} y={(Math.min(l.bottom, Math.max(l.top, here.y)) + rail) / 2 + l.text * 0.35} className="fill-volt">
                {heightText}
              </Tag>
            )}
            {!quiet && !outside && !rolling && here.y > l.top && here.y < l.bottom && (
              // Above the curve on its inner side, or below it on its outer side, away from the scale.
              <Tag l={l} {...besides(l, here.x, height < 0 ? side : -side, slopeText)} y={height < 0 ? Math.min(l.bottom - l.text * 0.5, Math.max(here.y + l.text * 1.5, rail + l.text * 2.9)) : Math.max(l.top + l.text * 2.9, here.y - l.text * 0.6)} className="fill-ohm">
                {slopeText}
              </Tag>
            )}

            {claim !== null && Number.isFinite(claim) && <Yours l={l} x={toX(claim)} y={rail} />}
            <g {...drag} className={drag ? 'cursor-ew-resize touch-none select-none' : undefined}>
              {drag && <rect x={beadX - l.bead * 3} y={rail - l.bead * 3} width={l.bead * 6} height={l.bead * 6} fill="transparent" />}
              <Bead x={rolling?.x ?? beadX} y={rolling?.y ?? rail} r={l.bead} />
            </g>
            {drag && rounds === 0 && (
              <g className="animate-nudge fill-none stroke-chalk motion-reduce:animate-none" strokeWidth={l.tube * 0.4} strokeLinecap="round" strokeLinejoin="round">
                <path d={`M${beadX - l.bead * 1.7} ${rail - l.bead * 0.6}l${-l.bead * 0.6} ${l.bead * 0.6}l${l.bead * 0.6} ${l.bead * 0.6}M${beadX + l.bead * 1.7} ${rail - l.bead * 0.6}l${l.bead * 0.6} ${l.bead * 0.6}l${-l.bead * 0.6} ${l.bead * 0.6}`} />
              </g>
            )}
            {!rolling && (
              <Tag l={l} x={Math.min(l.right - l.text * 3.4, Math.max(l.left + l.text * 3.4, toX(guess)))} y={labelY} className="fill-amp">
                {outside ? `${guess > 0 ? '' : '← '}x = ${formatReading(guess)}${guess > 0 ? ' →' : ''}` : `x = ${formatReading(guess)}`}
              </Tag>
            )}
          </g>
        </g>
        {counter && <Counter l={l} guess={guess} crossing={nearest(crossings(spec), guess)} />}
      </Stage>
      {children}
    </div>
  )
}

interface Dot {
  x: number
  y: number
}
interface Scale {
  x: (value: number) => number
  y: (value: number) => number
  back: (position: number) => number
}

function scaleOf({ x: [x0, x1], y: [y0, y1] }: Window, l: Size): Scale {
  const [across, up] = [(l.right - l.left) / (x1 - x0), (l.bottom - l.top) / (y1 - y0)]
  return {
    x: (value) => l.left + (value - x0) * across,
    y: (value) => l.bottom - (value - y0) * up,
    back: (position) => x0 + (position - l.left) / across,
  }
}

/** The same picture, magnified round one point. */
function closeUp({ x, y }: Window, atX: number, atY: number, zoom: number): Window {
  const [w, h] = [(x[1] - x[0]) / zoom / 2, (y[1] - y[0]) / zoom / 2]
  return { x: [atX - w, atX + w], y: [atY - h, atY + h] }
}

/** 0 when a bead leaves the curve, 1 once it is on the rail. Only a step forward is acted out. */
function useTravel(rounds: number, run: string): number {
  const instant = useReducedMotion()
  const trip = `${run} ${rounds}`
  const [roll, setRoll] = useState({ trip, travel: 1 })
  const last = useRef({ rounds, run })
  // Before the picture is drawn, so the bead never flashes up at the end of its path.
  useLayoutEffect(() => {
    const forward = last.current.run === run && rounds === last.current.rounds + 1
    last.current = { rounds, run }
    setRoll({ trip, travel: forward && !instant ? 0 : 1 })
  }, [rounds, run, trip, instant])
  // A roll belongs to one line. If the start or the curve changes on the way, it is over.
  const travel = roll.trip === trip ? roll.travel : 1
  useAnimationLoop((seconds) => setRoll((now) => ({ ...now, travel: Math.min(1, now.travel + seconds / TRAVEL_SECONDS) })), travel < 1)
  // Slow at both ends.
  return travel * travel * (3 - 2 * travel)
}

const SPACING = [1, 2, 5]
function marks(from: number, to: number, most: number): number[] {
  const rough = (to - from) / most
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = (SPACING.find((s) => s * power >= rough) ?? 10) * power
  return Array.from({ length: Math.floor(to / step) - Math.ceil(from / step) + 1 }, (_, i) => Number(((Math.ceil(from / step) + i) * step).toPrecision(6)))
}

function Paper({ l, shot, scale }: { l: Size; shot: Window; scale: Scale }) {
  return (
    <>
      <rect x={l.left} y={l.top} width={l.right - l.left} height={l.bottom - l.top} rx={l.tube} fill="url(#m-case)" className="stroke-bench-line" strokeWidth={2} />
      <path
        d={[...marks(...shot.x, 8).map((x) => `M${scale.x(x)} ${l.top}V${l.bottom}`), ...marks(...shot.y, 8).map((y) => `M${l.left} ${scale.y(y)}H${l.right}`)].join('')}
        className="stroke-bench-line"
        strokeWidth={1}
        opacity={0.55}
      />
    </>
  )
}

function Rail({ l, y, thick, shot, scale }: { l: Size; y: number; thick: number; shot: Window; scale: Scale }) {
  return (
    <>
      <rect x={l.left} y={y} width={l.right - l.left} height={thick} fill="url(#m-steel)" stroke="#07171a" strokeWidth={1.5} />
      {marks(...shot.x, l.width > 500 ? 8 : 7).map((x) => {
        const at = scale.x(x)
        if (at < l.left + l.small || at > l.right - l.small) return null
        return (
          <g key={x}>
            <path d={`M${at} ${y + thick}v${l.small * 0.3}`} className="stroke-chalk-muted" strokeWidth={1.5} />
            <text x={at} y={y + thick + l.small * 1.25} textAnchor="middle" fontSize={l.small} className="fill-chalk-muted stroke-bench font-mono" strokeWidth={l.small * 0.3} paintOrder="stroke">
              {String(x).replace('-', '−')}
            </text>
          </g>
        )
      })}
    </>
  )
}

/** The curve itself, drawn through points close enough together to look smooth. */
function Rod({ shape, shot: { x: [from, to], y: [low, high] }, scale, thick }: { shape: Shape; shot: Window; scale: Scale; thick: number }) {
  const room = high - low
  const d = Array.from({ length: 241 }, (_, i) => {
    const x = from + ((to - from) * i) / 240
    // Far outside the picture, only the direction matters.
    const y = Math.min(high + room, Math.max(low - room, shape.f(x)))
    return `${i ? 'L' : 'M'}${scale.x(x).toFixed(1)} ${scale.y(y).toFixed(1)}`
  }).join('')
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke="#07171a" strokeWidth={thick * 1.5} />
      <path d={d} stroke="#a96f35" strokeWidth={thick} />
      <path d={d} stroke="#f0c987" strokeWidth={thick * 0.35} transform={`translate(${-thick * 0.12} ${-thick * 0.15})`} />
    </g>
  )
}

/** The tangent, from where it touches the curve to the rail, and a little further both ways. */
function StraightRod({ from, to, thick, long, faint = false }: { from: Dot; to: Dot; thick: number; long: number; faint?: boolean }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  if (length < 0.5 || !Number.isFinite(length)) return null
  const extra = long / length
  const [dx, dy] = [(to.x - from.x) * extra, (to.y - from.y) * extra]
  return <path d={`M${from.x - dx} ${from.y - dy}L${to.x + dx * (long > 500 ? 1 : 0)} ${to.y + dy * (long > 500 ? 1 : 0)}`} className="stroke-ohm" strokeWidth={thick} strokeLinecap="round" opacity={faint ? 0.35 : 1} />
}

/** A short piece of the tangent, held against the curve before it is followed. */
function Touch({ at, slope, scale, length, thick }: { at: Dot; slope: number; scale: Scale; length: number; thick: number }) {
  const [dx, dy] = [scale.x(1) - scale.x(0), slope * (scale.y(1) - scale.y(0))]
  const half = length / Math.hypot(dx, dy)
  if (!Number.isFinite(half)) return null
  return <path d={`M${at.x - dx * half} ${at.y - dy * half}L${at.x + dx * half} ${at.y + dy * half}`} className="stroke-ohm" strokeWidth={thick} strokeLinecap="round" />
}

function Bead({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r * 1.3} className="fill-amp" />
      <circle cx={x} cy={y} r={r} fill="url(#m-brass)" stroke="#07171a" strokeWidth={r * 0.14} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.22} fill="#fff" opacity={0.7} />
    </>
  )
}

/** A label with the bench's own colour behind it, so no line runs through the letters. */
function Tag({ l, x, y, anchor = 'middle', className, children }: { l: Size; x: number; y: number; anchor?: 'start' | 'middle' | 'end'; className: string; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={l.text} className={`stroke-bench font-mono font-semibold ${className}`} strokeWidth={l.text * 0.38} strokeLinejoin="round" paintOrder="stroke">
      {children}
    </text>
  )
}

/** Puts a label to one side of a point, or to the other if the picture ends first. */
function besides(l: Size, x: number, side: number, text: string): { x: number; anchor: 'start' | 'end' } {
  const room = text.length * l.text * 0.62 + l.text * 1.1
  const right = side > 0 ? x + room < l.right : x - room < l.left
  return { x: x + (right ? 1 : -1) * l.text * 0.8, anchor: right ? 'start' : 'end' }
}

/** How far along the rail the line comes down. */
function Run({ l, from, to, y, below, label }: { l: Size; from: number; to: number; y: number; below: boolean; label: string }) {
  const at = below ? y - l.text * 0.9 : y + l.text * 1.5
  return (
    <>
      <path d={`M${from} ${at}H${to}M${from} ${at - l.text * 0.35}v${l.text * 0.7}M${to} ${at - l.text * 0.35}v${l.text * 0.7}`} className="stroke-chalk" strokeWidth={l.tube * 0.35} />
      <Tag l={l} x={Math.min(from, to) - l.text * 0.6} y={at + l.text * 0.35} anchor="end" className="fill-chalk">
        {label}
      </Tag>
    </>
  )
}

/** Where a wrong formula says the line lands. */
function Yours({ l, x, y }: { l: Size; x: number; y: number }) {
  const at = Math.min(l.right - l.bead * 2, Math.max(l.left + l.bead * 2, x))
  const r = l.bead * 0.75
  return (
    <>
      <path d={`M${at - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`} className="stroke-ember" strokeWidth={l.tube * 0.7} strokeLinecap="round" />
      <Tag l={l} x={at} y={y - l.bead * 1.9} className="fill-[#ff9a76]">
        {x === at ? 'yours' : 'yours, further out'}
      </Tag>
    </>
  )
}

/** The guess to twelve decimals. Digits that already agree with the crossing are bright and underlined. */
function Counter({ l, guess, crossing }: { l: Size; guess: number; crossing: number }) {
  const far = Math.abs(guess) >= 1000
  const written = far ? '' : guess.toFixed(DECIMALS).replace('-', '−')
  const count = far ? 0 : decimalsRight(guess, crossing)
  const point = written.indexOf('.')
  const whole = guess.toFixed(DECIMALS).split('.')[0] === crossing.toFixed(DECIMALS).split('.')[0]
  const right = whole ? point + 1 + count : 0
  const size = l.text * 1.5
  const step = size * 0.62
  const wide = step * 17
  const left = (l.width - wide) / 2
  const top = l.text * 0.25
  const from = l.width / 2 - (written.length * step) / 2
  return (
    <g role="img" aria-label={far ? 'The guess is far off the picture' : `Guess ${written}. ${count} ${count === 1 ? 'decimal' : 'decimals'} right.`}>
      <g aria-hidden="true">
        <rect x={left} y={top} width={wide} height={size * 1.75} rx={l.tube} fill="#07171a" stroke="url(#m-bezel)" strokeWidth={l.tube * 0.5} />
        {far && (
          <text x={l.width / 2} y={top + size * 1.2} textAnchor="middle" fontSize={size * 0.8} className="fill-chalk-muted font-mono">
            far away
          </text>
        )}
        {[...written].map((digit, i) => (
          <text key={i} x={from + (i + 0.5) * step} y={top + size * 1.18} textAnchor="middle" fontSize={size} className={`font-mono ${i < right ? 'fill-amp font-semibold' : 'fill-[#7f989c]'}`}>
            {digit}
          </text>
        ))}
        {right > 0 && <path d={`M${from} ${top + size * 1.45}h${right * step}`} className="stroke-amp" strokeWidth={l.tube * 0.45} />}
      </g>
    </g>
  )
}
