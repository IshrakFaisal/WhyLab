import { type MouseEvent, useEffect, useRef } from 'react'
import { type Axis, FAILS, HOLDS, type TruthMap } from '../engine/truth-map/truth-map'

interface Point {
  x: number
  y: number
}

interface AxisLabel {
  title: string
  ticks: readonly number[]
}

interface Props {
  map: TruthMap
  xAxis: Axis & AxisLabel
  yAxis: Axis & AxisLabel
  /** Describes the map's result to screen readers. */
  summary: string
  selected: Point
  onSelect: (point: Point) => void
}

/** Canvas pixels per grid cell. A coarse grid needs more, or its stretched cells look blurred. */
const cellOf = (columns: number) => (columns < 50 ? 24 : 8)

/** Draws the map. Clicking is a shortcut for the sliders, which also work by keyboard. */
export function TruthMapView({ map, xAxis, yAxis, summary, selected, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d')
    if (context) drawCells(context, map.cells, xAxis.count, yAxis.count)
  }, [map, xAxis.count, yAxis.count])

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    onSelect({
      x: valueAt(xAxis, (event.clientX - box.left) / box.width),
      y: valueAt(yAxis, 1 - (event.clientY - box.top) / box.height),
    })
  }

  const left = `${100 * fractionOf(xAxis, selected.x)}%`
  const bottom = `${100 * fractionOf(yAxis, selected.y)}%`

  return (
    <div className="text-sm text-muted sm:col-span-2 sm:row-start-3">
      <p aria-hidden="true">{yAxis.title}</p>
      <div className="mt-2 grid grid-cols-[1.75rem_1fr] pr-2">
        <div aria-hidden="true" className="relative tabular-nums">
          {yAxis.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-2 translate-y-1/2 leading-none"
              style={{ bottom: `${100 * fractionOf(yAxis, tick)}%` }}
            >
              {tick}
            </span>
          ))}
        </div>
        <div
          data-testid="map-surface"
          onClick={handleClick}
          className="relative aspect-4/3 cursor-crosshair border border-muted sm:aspect-16/9"
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={summary}
            width={xAxis.count * cellOf(xAxis.count)}
            height={yAxis.count * cellOf(xAxis.count)}
            className="absolute inset-0 size-full"
          />
          <div aria-hidden="true" className="pointer-events-none">
            <div className="absolute inset-y-0 w-px bg-ink" style={{ left }} />
            <div className="absolute inset-x-0 h-px bg-ink" style={{ bottom }} />
            <div
              data-testid="map-marker"
              className="absolute size-4 -translate-x-1/2 translate-y-1/2 rounded-full border-4 border-ink bg-white ring-2 ring-white"
              style={{ left, bottom }}
            />
          </div>
        </div>
        <div aria-hidden="true" className="relative col-start-2 mt-2 h-5 tabular-nums">
          {xAxis.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute -translate-x-1/2"
              style={{ left: `${100 * fractionOf(xAxis, tick)}%` }}
            >
              {tick}
            </span>
          ))}
        </div>
      </div>
      <p aria-hidden="true" className="pl-7 text-center">
        {xAxis.title}
      </p>
    </div>
  )
}

function fractionOf(axis: Axis, value: number): number {
  return (value - axis.min) / (axis.max - axis.min)
}

function valueAt(axis: Axis, fraction: number): number {
  return axis.min + Math.min(1, Math.max(0, fraction)) * (axis.max - axis.min)
}

function drawCells(context: CanvasRenderingContext2D, cells: Uint8Array, columns: number, rows: number) {
  const colour = (name: string) => getComputedStyle(context.canvas).getPropertyValue(`--color-${name}`)
  const fails = pattern(context, colour('fails-soft'), colour('fails'), 'diagonal')
  const undefinedFill = pattern(context, colour('undefined-soft'), colour('undefined'), 'horizontal')
  const holds = colour('holds')
  const size = cellOf(columns)

  cells.forEach((cell, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    context.fillStyle = cell === HOLDS ? holds : cell === FAILS ? fails : undefinedFill
    // Row 0 is the lowest current, so it goes at the bottom.
    context.fillRect(column * size, (rows - 1 - row) * size, size, size)
  })
}

/** A striped fill, so states can be told apart without colour. */
function pattern(
  context: CanvasRenderingContext2D,
  background: string,
  line: string,
  direction: 'diagonal' | 'horizontal',
): CanvasPattern | string {
  const size = 16
  const tile = document.createElement('canvas')
  tile.width = size
  tile.height = size
  const pen = tile.getContext('2d')
  if (!pen) return background
  pen.fillStyle = background
  pen.fillRect(0, 0, size, size)
  pen.strokeStyle = line
  pen.lineWidth = 4
  pen.beginPath()
  if (direction === 'horizontal') {
    pen.moveTo(0, size / 2)
    pen.lineTo(size, size / 2)
  } else {
    // Three parallel strokes, so the line also covers the tile's corners.
    for (const offset of [-size, 0, size]) {
      pen.moveTo(offset - size, size * 2)
      pen.lineTo(offset + size * 2, -size)
    }
  }
  pen.stroke()
  return context.createPattern(tile, 'repeat') ?? background
}
