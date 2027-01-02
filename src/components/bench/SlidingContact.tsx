import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { COIL_LENGTH } from '../../simulations/ohms-law/bench'
import { type BenchLayout, contactX, pointerAt } from './geometry'

interface Props {
  layout: Pick<BenchLayout, 'coil' | 'rod' | 'knob'>
  length: number
  /** Drawn position; may lag behind `length` while it settles. */
  shownLength: number
  onChange?: (length: number) => void
  hint?: boolean
  name?: string
  /** Lengths the contact can reach, in cm. */
  range?: typeof COIL_LENGTH
}

/** The brass contact that slides along the coil and sets how much of it carries current. */
export function SlidingContact({ layout, length, shownLength, onChange, hint = false, name = 'Sliding contact', range = COIL_LENGTH }: Props) {
  const { rod, coil, knob } = layout
  const grab = useRef<number | null>(null)
  const x = contactX(layout, shownLength)
  const top = rod - knob * 0.45
  const bottom = coil.y - coil.radius

  const set = (value: number) => {
    const stepped = Math.round(value / range.step) * range.step
    onChange?.(Math.min(range.max, Math.max(range.min, stepped)))
  }

  function press(event: PointerEvent<SVGGElement>) {
    event.currentTarget.setPointerCapture?.(event.pointerId)
    grab.current = pointerAt(event).x - contactX(layout, length)
  }

  function move(event: PointerEvent<SVGGElement>) {
    if (grab.current === null) return
    const pointer = pointerAt(event)
    set((pointer.x - grab.current - coil.x) / coil.perCm)
  }

  function pressKey(event: KeyboardEvent) {
    const { step, min, max } = range
    const next = {
      ArrowRight: length + step,
      ArrowUp: length + step,
      ArrowLeft: length - step,
      ArrowDown: length - step,
      PageUp: length + 2,
      PageDown: length - 2,
      Home: min,
      End: max,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    set(next)
  }

  const control = onChange && {
    tabIndex: 0,
    onPointerDown: press,
    onPointerMove: move,
    onPointerUp: () => (grab.current = null),
    onPointerCancel: () => (grab.current = null),
    onKeyDown: pressKey,
  }

  return (
    <g
      data-part="contact"
      role="slider"
      aria-label={name}
      aria-valuemin={range.min}
      aria-valuemax={range.max}
      aria-valuenow={length}
      aria-valuetext={`${length} centimetres of coil`}
      aria-disabled={!onChange}
      {...control}
      className={onChange ? 'cursor-ew-resize touch-none select-none' : undefined}
      transform={`translate(${x} 0)`}
    >
      <rect x={-knob * 0.8} y={top - 10} width={knob * 1.6} height={coil.y + coil.radius - top + 10} fill="transparent" />
      <path
        d={`M${-knob * 0.1} ${rod}L${-knob * 0.07} ${bottom - 4}Q0 ${bottom + 5} ${knob * 0.07} ${bottom - 4}L${knob * 0.1} ${rod}Z`}
        fill="url(#m-brass)"
      />
      <rect x={-knob / 2} y={top + knob * 0.1} width={knob} height={knob * 0.9} rx={knob * 0.18} fill="#000" opacity={0.35} />
      <rect x={-knob / 2} y={top} width={knob} height={knob * 0.9} rx={knob * 0.18} fill="url(#m-brass)" stroke="#5d3a18" strokeWidth={knob * 0.03} />
      {[-0.18, 0, 0.18].map((offset) => (
        <line
          key={offset}
          x1={offset * knob}
          x2={offset * knob}
          y1={top + knob * 0.42}
          y2={top + knob * 0.74}
          stroke="#5d3a18"
          strokeWidth={knob * 0.05}
          strokeLinecap="round"
        />
      ))}
      {hint && (
        <g className="animate-nudge fill-none stroke-chalk motion-reduce:animate-none" strokeWidth={3} strokeLinecap="round">
          <path d={`M${-knob * 0.72} ${rod - 7}l-8 7l8 7`} />
          <path d={`M${knob * 0.72} ${rod - 7}l8 7l-8 7`} />
        </g>
      )}
      <rect
        className="focus-frame stroke-chalk"
        x={-knob * 0.7}
        y={top - 7}
        width={knob * 1.4}
        height={knob * 0.9 + 14}
        rx={8}
        fill="none"
        strokeWidth={3}
      />
    </g>
  )
}
