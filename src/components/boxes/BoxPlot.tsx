import type { Reading } from '../../lessons/thevenin/readings'
import type { Steady } from '../../simulations/norton/box'
import type { StandIn } from '../../simulations/thevenin/box'
import { Plot, type PlotCurve, type PlotPoint } from '../graphs/Plot'

type Axes = Pick<Parameters<typeof Plot>[0], 'x' | 'y'>

const AXES: Axes = { x: { label: 'Current (A)', max: 3, ticks: [0, 1, 2, 3] }, y: { label: 'Voltage (V)', max: 12, ticks: [0, 3, 6, 9, 12] } }
export const WIDE_AXES: Axes = { x: { label: 'Current (A)', max: 6, ticks: [0, 2, 4, 6] }, y: { label: 'Voltage (V)', max: 18, ticks: [0, 6, 12, 18] } }

/** The straight line V = Vth − I × Rth, cut off at the edges of the graph. */
export function lineOf({ voltage, resistance }: StandIn, { x, y } = AXES): PlotPoint[] {
  const at = (current: number) => ({ x: current, y: voltage - current * resistance })
  return [at(Math.max(0, (voltage - y.max) / resistance)), at(Math.min(x.max, voltage / resistance))]
}

/** A student's box as a line, with its label clear of the line. */
export function boxLine(name: string, standIn: StandIn, axes = AXES): PlotCurve[] {
  if (standIn.voltage === 0) return []
  const points = lineOf(standIn, axes)
  const { x, y } = axes
  const end = points.at(-1)!.x
  return [{ name, points, labelAt: { x: end < x.max * 0.6 ? end + x.max * 0.03 : x.max * 0.04, y: y.max * 0.05 } }]
}

interface Props {
  readings?: readonly Reading[]
  curves?: readonly PlotCurve[]
  live?: PlotPoint | null
  summary: string
  axes?: Axes
}

/** Terminal voltage against the current a box gives. */
export function BoxPlot({ readings = [], curves, live, summary, axes = AXES }: Props) {
  return <Plot {...axes} summary={summary} curves={curves} live={live} series={[{ name: '', points: readings.map((r) => ({ x: r.current, y: r.voltage })) }]} />
}

const TURNED: Axes = { x: { label: 'Voltage (V)', max: 12, ticks: [0, 3, 6, 9, 12] }, y: { label: 'Current (A)', max: 3, ticks: [0, 1, 2, 3] } }
export const WIDE_TURNED: Axes = { x: { label: 'Voltage (V)', max: 18, ticks: [0, 6, 12, 18] }, y: { label: 'Current (A)', max: 4, ticks: [0, 1, 2, 3, 4] } }

/** The straight line I = IN − V ÷ RN, cut off at the edges of the graph. */
export function steadyLine(name: string, { amps, coil }: Steady, { x, y } = TURNED): PlotCurve[] {
  if (amps === 0) return []
  const at = (voltage: number) => ({ x: voltage, y: amps - voltage / coil })
  const [from, to] = [Math.max(0, (amps - y.max) * coil), Math.min(x.max, amps * coil)]
  const beside = at(from + (to - from) * 0.8)
  return [{ name, points: [at(from), at(to)], labelAt: { x: Math.min(beside.x, x.max * 0.78), y: Math.min(beside.y + y.max * 0.09, y.max * 0.9) } }]
}

/** The same readings turned round: the current a box gives against its terminal voltage. */
export function CurrentPlot({ readings = [], curves, live, summary, axes = TURNED }: Props) {
  return <Plot {...axes} summary={summary} curves={curves} live={live} series={[{ name: '', points: readings.map((r) => ({ x: r.voltage, y: r.current })) }]} />
}
