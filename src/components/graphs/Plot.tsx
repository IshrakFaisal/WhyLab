import type { ReactNode, Ref } from 'react'

export interface PlotAxis {
  label: string
  max: number
  ticks: readonly number[]
}

export interface PlotPoint {
  x: number
  y: number
}

export interface PlotSeries {
  name: string
  points: readonly PlotPoint[]
  /** Draw a line from the origin through the points. */
  line?: boolean
}

export interface PlotCurve {
  name: string
  points: readonly PlotPoint[]
  dashed?: boolean
  /** Where the label starts. Above the curve's last point if left out. */
  labelAt?: PlotPoint
}

export interface PlotScale {
  x: (value: number) => number
  y: (value: number) => number
  /** Turns a horizontal position in the drawing back into a value on the x axis. */
  invertX: (position: number) => number
}

interface Props {
  x: PlotAxis
  y: PlotAxis
  /** Describes the graph for screen readers. */
  summary: string
  series?: readonly PlotSeries[]
  curves?: readonly PlotCurve[]
  /** The bench's present state, so the graph moves with the experiment. */
  live?: PlotPoint | null
  svgRef?: Ref<SVGSVGElement>
  overlay?: (scale: PlotScale) => ReactNode
}

const WIDTH = 360
const HEIGHT = 226
const LEFT = 40
const RIGHT = 14
const TOP = 26
const BOTTOM = 42

const SQUARE = (HEIGHT - TOP - BOTTOM) / 12
const GRAPH_PAPER = [
  ...Array.from({ length: 13 }, (_, i) => `M${LEFT} ${TOP + i * SQUARE}H${WIDTH - RIGHT}`),
  ...Array.from({ length: Math.floor((WIDTH - LEFT - RIGHT) / SQUARE) + 1 }, (_, i) => `M${LEFT + i * SQUARE} ${TOP}V${HEIGHT - BOTTOM}`),
].join('')

export function Plot({ x, y, summary, series = [], curves = [], live, svgRef, overlay }: Props) {
  const scale: PlotScale = {
    x: (value) => LEFT + (value / x.max) * (WIDTH - LEFT - RIGHT),
    y: (value) => HEIGHT - BOTTOM - (value / y.max) * (HEIGHT - TOP - BOTTOM),
    invertX: (position) => ((position - LEFT) / (WIDTH - LEFT - RIGHT)) * x.max,
  }
  const toLine = (points: readonly PlotPoint[]) =>
    points.map((p, i) => `${i ? 'L' : 'M'}${scale.x(p.x).toFixed(1)} ${scale.y(p.y).toFixed(1)}`).join('')

  return (
    <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full font-sans" role="group" aria-label={summary}>
      <g aria-hidden="true">
        <rect x={LEFT} y={TOP} width={WIDTH - LEFT - RIGHT} height={HEIGHT - TOP - BOTTOM} className="fill-white" />
        <path d={GRAPH_PAPER} fill="none" className="stroke-petrol" strokeWidth={0.7} opacity={0.13} />
        <g className="fill-muted text-[12px] tabular-nums">
          {y.ticks.map((tick) => (
            <g key={tick}>
              <line x1={LEFT} x2={WIDTH - RIGHT} y1={scale.y(tick)} y2={scale.y(tick)} className={tick ? 'stroke-line' : 'stroke-muted'} />
              <text x={LEFT - 8} y={scale.y(tick) + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          {x.ticks.map((tick) => (
            <text key={tick} x={scale.x(tick)} y={HEIGHT - BOTTOM + 17} textAnchor="middle">
              {tick}
            </text>
          ))}
          <text x={0} y={12} className="font-medium">
            {y.label}
          </text>
          <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end" className="font-medium">
            {x.label}
          </text>
        </g>

        {curves.map((curve) => (
          <path
            key={curve.name}
            d={toLine(curve.points)}
            fill="none"
            className={curve.dashed ? 'stroke-muted' : 'stroke-petrol'}
            strokeWidth={2.5}
            strokeDasharray={curve.dashed ? '5 5' : undefined}
          />
        ))}
        {curves.map((curve) => {
          const end = curve.labelAt ?? curve.points.at(-1)
          return (
            end && (
              <text
                key={curve.name}
                x={scale.x(end.x)}
                y={scale.y(end.y) - (curve.labelAt ? 0 : 7)}
                textAnchor={curve.labelAt ? 'start' : end.x > x.max * 0.7 ? 'end' : 'middle'}
                className="fill-ink text-[12px] font-medium"
              >
                {curve.name}
              </text>
            )
          )
        })}

        {series.map(({ name, points, line }, index) => {
          const last = points.reduce<PlotPoint | null>((far, p) => (!far || Math.hypot(p.x / x.max, p.y / y.max) > Math.hypot(far.x / x.max, far.y / y.max) ? p : far), null)
          return (
            <g key={name}>
              {line && last && <path d={toLine([{ x: 0, y: 0 }, last])} className="animate-enter stroke-amp-ink/45" strokeWidth={2} />}
              {points.map((p) => (
                <Marker key={`${p.x},${p.y}`} shape={index % 3} cx={scale.x(p.x)} cy={scale.y(p.y)} />
              ))}
              {last && (
                <text x={scale.x(last.x) + 9} y={scale.y(last.y) - 7} className="fill-ink text-[12px] font-medium">
                  {name}
                </text>
              )}
            </g>
          )
        })}

        {live && (
          <g>
            <path
              d={`M${LEFT} ${scale.y(live.y)}H${scale.x(live.x)}V${HEIGHT - BOTTOM}`}
              fill="none"
              className="stroke-amp-ink"
              strokeDasharray="2 4"
            />
            <circle cx={scale.x(live.x)} cy={scale.y(live.y)} r={13} className="fill-amp-ink" opacity={0.15} />
            <circle cx={scale.x(live.x)} cy={scale.y(live.y)} r={6} className="fill-white stroke-amp-ink" strokeWidth={3} />
          </g>
        )}
      </g>
      {overlay?.(scale)}
    </svg>
  )
}

/** A different shape for each coil, so they can be told apart without colour. */
function Marker({ shape, cx, cy }: { shape: number; cx: number; cy: number }) {
  const paint = 'fill-amp-ink stroke-page'
  if (shape === 1) return <rect x={cx - 5} y={cy - 5} width={10} height={10} className={paint} />
  if (shape === 2) return <path d={`M${cx} ${cy - 6}l6 11h-12z`} className={paint} />
  return <circle cx={cx} cy={cy} r={5.5} className={paint} />
}
