import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { formatCurrent } from '../../utils/format'
import { toDrawing } from '../bench/geometry'
import { Plot } from './Plot'

export const MEASURE_X = { label: 'Current (A)', max: 2.4, ticks: [0, 0.6, 1.2, 1.8, 2.4] }
export const VOLTAGE_Y = { label: 'Voltage (V)', max: 12, ticks: [0, 3, 6, 9, 12] }

interface Props {
  known: { voltage: number; current: number }
  at: number
  value: number
  onChange?: (current: number) => void
}

/** A graph with one measured point and a marker students drag to say where the next one will land. */
export function PredictionPlot({ known, at, value, onChange }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const set = (current: number) =>
    onChange?.(Number(Math.min(MEASURE_X.max, Math.max(0, Math.round(current * 20) / 20)).toFixed(2)))

  function pressKey(event: KeyboardEvent) {
    const next = {
      ArrowRight: value + 0.05,
      ArrowUp: value + 0.05,
      ArrowLeft: value - 0.05,
      ArrowDown: value - 0.05,
      PageUp: value + 0.3,
      PageDown: value - 0.3,
      Home: 0,
      End: MEASURE_X.max,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    set(next)
  }

  return (
    <Plot
      svgRef={svg}
      x={MEASURE_X}
      y={VOLTAGE_Y}
      summary={`Voltage against current. Measured: ${known.voltage} volts at ${formatCurrent(known.current)} amperes.`}
      series={[{ name: 'measured', points: [{ x: known.current, y: known.voltage }] }]}
      overlay={(scale) => {
        const follow = (event: PointerEvent) => set(scale.invertX(toDrawing(svg.current, event).x))
        return (
          <g
            data-part="prediction"
            role="slider"
            tabIndex={onChange ? 0 : undefined}
            aria-label={`Predicted current at ${at} volts`}
            aria-disabled={!onChange}
            aria-valuemin={0}
            aria-valuemax={MEASURE_X.max}
            aria-valuenow={value}
            aria-valuetext={`${formatCurrent(value)} amperes`}
            className={onChange ? 'cursor-ew-resize touch-none' : undefined}
            onKeyDown={onChange && pressKey}
            onPointerDown={(event) => {
              if (!onChange) return
              dragging.current = true
              event.currentTarget.setPointerCapture?.(event.pointerId)
              follow(event)
            }}
            onPointerMove={(event) => dragging.current && follow(event)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <rect x={scale.x(0) - 8} y={scale.y(at) - 24} width={scale.x(MEASURE_X.max) - scale.x(0) + 20} height={48} fill="transparent" />
            <line x1={scale.x(0)} x2={scale.x(MEASURE_X.max)} y1={scale.y(at)} y2={scale.y(at)} className="stroke-volt-ink" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" />
            <circle cx={scale.x(value)} cy={scale.y(at)} r={11} className="fill-page stroke-volt-ink" strokeWidth={3} />
            <text x={scale.x(value)} y={scale.y(at) + 4.5} textAnchor="middle" className="fill-volt-ink text-[13px] font-bold">
              ?
            </text>
            <text
              x={Math.min(scale.x(value), 330)}
              y={scale.y(at) + 29}
              textAnchor="middle"
              className="fill-volt-ink font-mono text-[13px] font-medium"
            >
              {formatCurrent(value)} A
            </text>
            <circle className="focus-frame fill-none stroke-holds" cx={scale.x(value)} cy={scale.y(at)} r={16} strokeWidth={3} />
          </g>
        )
      }}
    />
  )
}
