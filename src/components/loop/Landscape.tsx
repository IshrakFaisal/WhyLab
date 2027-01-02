import { useEffect, useRef } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { levelsOf } from '../../simulations/kvl/loop'

export interface Stretch {
  /** Where this part of the circuit begins and ends, left to right, in drawing units. */
  from: number
  to: number
  /** Change in level met on the way, in volts. */
  change: number
  /** Leave out to draw the change without a figure. */
  label?: string
}

interface Props {
  box: { x: number; y: number; width: number; height: number }
  stretches: readonly Stretch[]
  /** The walker goes right to left. */
  reversed?: boolean
  text: number
  running: boolean
  /** Lowest and highest level always in view, in volts. */
  range?: readonly [number, number]
  /** What the levels describe, for screen readers. */
  summary: string
}

const WALK_SECONDS = 7

/**
 * Voltage drawn as height along the loop. The left and right edges are the same point of the circuit,
 * so a walk that ends at a different height than it began cannot be right.
 */
export function Landscape({ box, stretches, reversed = false, text, running, range = [0, 12], summary }: Props) {
  const walker = useRef<SVGGElement>(null)
  const walked = useRef(0)

  const levels = levelsOf(stretches.map((s) => s.change))
  const [low, high] = [Math.min(range[0], ...levels), Math.max(range[1], ...levels)]
  const edge = text * 0.7
  const top = box.y + text * 2
  const bottom = box.y + box.height - text * 1.9
  const y = (level: number) => bottom - ((level - low) / (high - low)) * (bottom - top)

  const points = [{ x: box.x + edge, y: y(0) }]
  stretches.forEach(({ from, to }, i) => points.push({ x: from, y: y(levels[i]!) }, { x: to, y: y(levels[i + 1]!) }))
  const end = levels.at(-1)!
  points.push({ x: box.x + box.width - edge, y: y(end) })
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')
  const closes = Math.abs(end) < 0.005

  function place() {
    const [start, finish] = [points[0]!.x, points.at(-1)!.x]
    const share = reversed ? 1 - walked.current : walked.current
    const x = start + share * (finish - start)
    const next = Math.max(1, points.findIndex((p) => p.x >= x))
    const [a, b] = [points[next - 1]!, points[next]!]
    const height = b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
    walker.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${height.toFixed(1)})`)
  }
  useEffect(place)
  useAnimationLoop((seconds) => {
    walked.current = (walked.current + seconds / WALK_SECONDS) % 1
    place()
  }, running)

  return (
    <g role="img" aria-label={summary}>
      {range.map((level) => (
        <line key={level} x1={box.x + edge} x2={box.x + box.width - edge} y1={y(level)} y2={y(level)} className="stroke-bench-line" strokeWidth={1.5} strokeDasharray="4 6" />
      ))}
      <path d={`${line}V${y(0)}H${points[0]!.x}Z`} className="fill-volt" opacity={0.13} />
      <path d={line} fill="none" className="stroke-volt" strokeWidth={text * 0.2} strokeLinejoin="round" strokeLinecap="round" />
      {stretches.map(({ from, to, label }, i) => {
        if (!label) return null
        const [before, after] = [levels[i]!, levels[i + 1]!]
        const rising = after > before !== reversed
        // Above the higher end, so a label never sits on the line.
        return (
          <text
            key={i}
            x={(from + to) / 2}
            y={Math.min(y(before), y(after)) - text * 0.55}
            textAnchor="middle"
            fontSize={text}
            className={`font-mono font-medium ${rising ? 'fill-volt' : 'fill-chalk'}`}
          >
            {label}
          </text>
        )
      })}
      {!closes && (
        <g className="stroke-fails" strokeWidth={text * 0.14}>
          <line x1={points.at(-1)!.x} x2={points.at(-1)!.x} y1={y(end)} y2={y(0)} strokeDasharray="5 5" />
          <circle cx={points.at(-1)!.x} cy={y(0)} r={text * 0.35} className="fill-bench" />
        </g>
      )}
      <text x={box.x + edge} y={bottom + text * 1.35} fontSize={text * 0.85} className="fill-chalk-muted">
        {reversed ? 'back at the start' : 'start'}
      </text>
      <text x={box.x + box.width - edge} y={bottom + text * 1.35} textAnchor="end" fontSize={text * 0.85} className="fill-chalk-muted">
        {reversed ? 'start' : 'back at the start'}
      </text>
      <g ref={walker}>
        <circle r={text * 0.55} className="fill-chalk stroke-bench" strokeWidth={2} />
        <path d="M-2.5 -3.5L2.5 0L-2.5 3.5" transform={reversed ? 'rotate(180)' : undefined} className="fill-none stroke-bench" strokeWidth={2} />
      </g>
    </g>
  )
}
