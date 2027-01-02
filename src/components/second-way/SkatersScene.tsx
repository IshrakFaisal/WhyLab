import { useRef, useState } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import type { SceneProps } from '../../lessons/second-way/way'
import { otherSpeed, type Skaters } from '../../simulations/momentum/skaters'
import { formatReading } from '../../utils/format'
import { Label } from './shared'

const WIDE = { width: 1000, metre: 105, ice: 330, kilo: 1.75, text: 23, plank: 470 }
const TALL = { width: 400, metre: 41, ice: 190, kilo: 0.95, text: 13.5, plank: 275 }

const [HOLD, GLIDE, REST] = [0.5, 1, 1.3]

/** Two skaters a second after pushing off, with the same picture as a balanced plank below. */
export function SkatersScene({ settings, hide, twin, tall, running }: SceneProps<Skaters>) {
  const l = tall ? TALL : WIDE
  const { a, b, v } = settings
  const unknown = hide !== false
  const other = otherSpeed(settings)
  const seconds = useGlide(running)
  const middle = l.width / 2
  const gap = l.text * 0.9
  const skaters = [
    { name: 'A', mass: a, speed: v, x: middle - gap - v * seconds * l.metre, way: -1 as const, fill: 'url(#m-brass)', known: true },
    { name: 'B', mass: b, speed: other, x: middle + gap + (unknown ? 0 : other * seconds * l.metre), way: 1 as const, fill: 'url(#m-round-tube)', known: !unknown },
  ]
  const ends = { a: middle - v * l.metre, b: middle + other * l.metre }

  return (
    <>
      <path d={`M${l.width * 0.01} ${l.ice}H${l.width * 0.99}`} className="stroke-chalk" strokeWidth={l.text * 0.16} strokeLinecap="round" />
      {Array.from({ length: 9 }, (_, i) => i - 4).map((m) => (
        <g key={m}>
          <path d={`M${middle + m * l.metre} ${l.ice}v${l.text * 0.4}`} className="stroke-chalk-muted" strokeWidth={1.5} />
          <Label x={middle + m * l.metre} y={l.ice + l.text * 1.4} size={l.text * 0.8} tone="quiet" figure>
            {Math.abs(m)}
            {m === 4 || m === -4 ? ' m' : ''}
          </Label>
        </g>
      ))}
      <path d={`M${middle} ${l.ice - l.text * 8}V${l.ice}`} className="stroke-chalk-muted" strokeWidth={1.5} strokeDasharray="6 6" />

      {skaters.map(({ name, mass, speed, x, way, fill, known }) => {
        const tall = (55 + mass) * l.kilo
        const wide = tall * 0.2 * (0.45 + mass / 110)
        const label = `Skater ${name}: ${mass} kilograms, ${known ? `glides ${way < 0 ? 'left' : 'right'} at ${formatReading(speed)} metres per second` : 'speed not shown'}`
        const shoulder = l.ice - tall * 0.66
        return (
          <g key={name} role="img" aria-label={label}>
            <g aria-hidden="true">
              <path d={`M${x - wide * 0.55} ${l.ice - 3}h${wide * 1.1}`} className="stroke-chalk" strokeWidth={l.text * 0.14} strokeLinecap="round" />
              <path d={`M${x - wide * 0.2} ${l.ice - 4}L${x} ${l.ice - tall * 0.36}L${x + wide * 0.3} ${l.ice - 4}`} className="fill-none stroke-bench-line" strokeWidth={wide * 0.3} strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M${x} ${shoulder + wide * 0.25}L${x - way * wide * 0.85} ${shoulder + wide * 0.35}`} className="stroke-bench-line" strokeWidth={wide * 0.24} strokeLinecap="round" />
              <rect x={x - wide / 2} y={shoulder} width={wide} height={tall * 0.36} rx={wide * 0.42} fill={fill} stroke="#07171a" strokeWidth={1.5} />
              <circle cx={x} cy={shoulder - wide * 0.38} r={wide * 0.34} fill={fill} stroke="#07171a" strokeWidth={1.5} />
            </g>
          </g>
        )
      })}

      <g aria-hidden="true">
        {skaters.map(({ name, mass, speed, way, known }) => (
          <g key={name}>
            <Label x={middle + way * l.metre * 2.9} y={l.text * 1.5} size={l.text}>
              {name}, {mass} kg
            </Label>
            <Label x={middle + way * l.metre * 2.9} y={l.text * 2.9} size={l.text * 1.15} tone="I" figure>
              {known ? `${formatReading(speed)} m/s` : '? m/s'}
            </Label>
          </g>
        ))}
      </g>

      {/* The same two masses, as far apart as they get in one second, balance at the start line. */}
      <g role="img" aria-label={unknown ? 'A balance plank, still empty' : `A plank with ${a} kilograms ${formatReading(v)} metres to the left and ${b} kilograms ${formatReading(other)} metres to the right. It balances at the start line`}>
        <g aria-hidden="true">
          <path d={`M${middle} ${l.plank}l${l.text * 0.8} ${l.text * 1.5}h${-l.text * 1.6}Z`} className="fill-volt" />
          {unknown ? (
            <Label x={middle} y={l.plank + l.text * 2.9} size={l.text} tone="quiet">
              Where the two would balance
            </Label>
          ) : (
            <>
              <path d={`M${ends.a - l.text} ${l.plank}H${ends.b + l.text}`} className="stroke-wire" strokeWidth={l.text * 0.3} strokeLinecap="round" />
              {[
                { x: ends.a, mass: a, fill: 'url(#m-brass)' },
                { x: ends.b, mass: b, fill: 'url(#m-round-tube)' },
              ].map(({ x, mass, fill }, i) => (
                <rect key={i} x={x - l.text * 0.9} y={l.plank - l.text * 0.15 - mass * l.kilo * 0.4} width={l.text * 1.8} height={mass * l.kilo * 0.4} rx={2} fill={fill} stroke="#07171a" strokeWidth={1.5} />
              ))}
              <Label x={middle} y={l.plank + l.text * 2.9} size={l.text}>
                After 1 s they balance at the start line{twin ? ': total 0' : ''}
              </Label>
            </>
          )}
        </g>
      </g>
    </>
  )
}

/** Seconds since the push. Repeats while running, and rests at one second when still. */
function useGlide(running: boolean) {
  const clock = useRef(0)
  const [seconds, setSeconds] = useState(1)
  useAnimationLoop((step) => {
    clock.current = (clock.current + step) % (HOLD + GLIDE + REST)
    setSeconds(Math.min(GLIDE, Math.max(0, clock.current - HOLD)))
  }, running)
  return running ? seconds : 1
}
