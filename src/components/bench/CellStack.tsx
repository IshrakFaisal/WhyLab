import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { type BenchLayout, stackTop, pointerAt } from './geometry'

interface Props {
  layout: Pick<BenchLayout, 'battery'>
  cells: number
  /** Leave out to draw a battery that can't be changed. */
  onChange?: (cells: number) => void
  hint?: boolean
}

/** A battery built from 1.5 V cells. Tap or drag to add and remove them. */
export function CellStack({ layout, cells, onChange, hint = false }: Props) {
  const { x, bottom, cellWidth: w, cellHeight: h } = layout.battery
  const drag = useRef({ active: false, moved: false })
  const top = stackTop(layout, Math.max(MAX_CELLS, cells))

  const cellAt = (event: PointerEvent<SVGGElement>) => {
    const { y } = pointerAt(event)
    return Math.min(MAX_CELLS, Math.max(0, Math.ceil((bottom - y) / h)))
  }

  function press(event: PointerEvent<SVGGElement>) {
    drag.current = { active: true, moved: false }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function move(event: PointerEvent<SVGGElement>) {
    if (!drag.current.active) return
    const next = cellAt(event)
    if (next !== cells && (drag.current.moved || Math.abs(next - cells) <= 1)) {
      drag.current.moved = true
      onChange?.(next)
    }
  }

  function release(event: PointerEvent<SVGGElement>) {
    if (drag.current.active && !drag.current.moved) {
      const tapped = Math.max(1, cellAt(event))
      onChange?.(tapped === cells ? cells - 1 : tapped) // tapping the top cell takes it off
    }
    drag.current.active = false
  }

  function pressKey(event: KeyboardEvent) {
    const next = { ArrowUp: cells + 1, ArrowRight: cells + 1, ArrowDown: cells - 1, ArrowLeft: cells - 1, Home: 0, End: MAX_CELLS }[
      event.key
    ]
    if (next === undefined) return
    event.preventDefault()
    onChange?.(Math.min(MAX_CELLS, Math.max(0, next)))
  }

  const volts = (cells * CELL_VOLTAGE).toFixed(1)
  const control = onChange
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-orientation': 'vertical' as const,
        'aria-valuemin': 0,
        'aria-valuemax': MAX_CELLS,
        'aria-valuenow': cells,
        'aria-valuetext': `${cells} cells, ${volts} volts`,
        onPointerDown: press,
        onPointerMove: move,
        onPointerUp: release,
        onPointerCancel: () => (drag.current.active = false),
        onKeyDown: pressKey,
      }
    : { role: 'img' }

  return (
    <g
      data-part="cells"
      aria-label={onChange ? 'Battery cells' : `Battery: ${cells} cells, ${volts} volts`}
      {...control}
      className={onChange ? 'cursor-pointer touch-none select-none' : undefined}
    >
      <rect x={x - w / 2 - 8} y={top - 8} width={w + 16} height={bottom - top + 16} fill="transparent" />
      {Array.from({ length: Math.max(MAX_CELLS, cells) }, (_, i) => {
        const y = bottom - (i + 1) * h
        return i < cells ? (
          <g key={i}>
            <rect x={x - w / 2} y={y + 3} width={w} height={h - 4} rx={h * 0.16} fill="#1b3f46" stroke="#0a1b1e" />
            <rect x={x - w / 2} y={y + 3} width={w} height={h * 0.3} rx={h * 0.14} className="fill-volt" />
            <rect x={x - w * 0.13} y={y} width={w * 0.26} height={4} rx={1.5} fill="#e6ebe8" />
            {h >= 19 && (
              <text x={x} y={y + h * 0.77} textAnchor="middle" fontSize={h * 0.36} className="fill-chalk font-mono" aria-hidden="true">
                1.5 V
              </text>
            )}
          </g>
        ) : (
          onChange && (
            <rect
              key={i}
              x={x - w / 2}
              y={y + 3}
              width={w}
              height={h - 4}
              rx={h * 0.16}
              fill="none"
              strokeDasharray="4 5"
              className={`stroke-wire ${hint && i === cells ? 'animate-nudge stroke-volt motion-reduce:animate-none' : ''}`}
            />
          )
        )
      })}
      {cells > 0 && <rect x={x - w / 2} y={bottom - cells * h + 3} width={w} height={cells * h - 4} rx={h * 0.16} fill="url(#m-round-cell)" pointerEvents="none" />}
      <rect
        className="focus-frame stroke-chalk"
        x={x - w / 2 - 7}
        y={top - 7}
        width={w + 14}
        height={bottom - top + 14}
        rx={8}
        fill="none"
        strokeWidth={3}
      />
    </g>
  )
}
