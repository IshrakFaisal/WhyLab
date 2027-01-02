import type { SceneProps } from '../../lessons/second-way/way'
import { batteryAlone, type Currents, type Sheets, supplyAlone, together } from '../../simulations/norton/sheets'
import { formatQuantity } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { Wire } from '../bench/Wire'
import { CurrentArrow, Label, line } from './shared'

const WIDE = { text: 19, unit: 3, sheets: [{ x: 14, y: 52, width: 478, height: 272 }, { x: 508, y: 52, width: 478, height: 272 }, { x: 190, y: 382, width: 620, height: 296 }], plus: { x: 500, y: 190 }, equals: { x: 500, y: 356 } }
const TALL = { text: 12.5, unit: 1.9, sheets: [{ x: 4, y: 44, width: 192, height: 194 }, { x: 204, y: 44, width: 192, height: 194 }, { x: 40, y: 276, width: 320, height: 236 }], plus: { x: 200, y: 141 }, equals: { x: 200, y: 260 } }

export function SheetsScene({ settings, hide, twin, tall, running }: SceneProps<Sheets>) {
  const l = tall ? TALL : WIDE
  const { battery, held } = settings
  const sheets = [
    { title: twin ? `${tall ? 'Like' : 'Acts like'} a steady ${amps(battery / 6)}` : tall ? 'Battery alone' : 'Battery alone, terminals at 0 V', battery, held: 0, currents: batteryAlone(settings) },
    { title: twin ? `${tall ? 'Like' : 'Acts like'} one 4 Ω coil` : tall ? 'Supply alone' : 'Supply alone, battery swapped for wire', battery: 0, held, currents: supplyAlone(settings) },
    { title: 'Both at once', battery, held, currents: together(settings) },
  ]
  return (
    <>
      {sheets.map((sheet, i) => (
        <Sheet key={i} {...sheet} box={l.sheets[i]!} text={l.text} unit={l.unit * (i === 2 ? 1.25 : 1)} unknown={i === 2 && hide !== false} running={running} sum={i === 2} />
      ))}
      <Joint {...l.plus} size={l.text} sign="+" />
      <Joint {...l.equals} size={l.text} sign="=" />
    </>
  )
}

const amps = (value: number) => `${formatQuantity(Number(Math.abs(value).toFixed(2)))} A`

const Joint = ({ x, y, size, sign }: { x: number; y: number; size: number; sign: string }) => (
  <g aria-hidden="true">
    <circle cx={x} cy={y} r={size * 1.05} className="fill-volt stroke-bench" strokeWidth={2} />
    <text x={x} y={y + size * 0.5} fontSize={size * 1.6} textAnchor="middle" className="fill-bench font-bold">
      {sign}
    </text>
  </g>
)

interface SheetProps {
  box: { x: number; y: number; width: number; height: number }
  title: string
  battery: number
  held: number
  currents: Currents
  text: number
  unit: number
  unknown: boolean
  running: boolean
  sum: boolean
}

/** Box A drawn once: battery and coil on the left, a coil across the middle, terminals on the right. */
function Sheet({ box, title, battery, held, currents, text, unit, unknown, running, sum }: SheetProps) {
  const left = box.x + text * 2.3
  const right = box.x + box.width - text * 2.2
  const middle = left + (right - left) * 0.56
  const top = box.y + text * 5.5
  const bottom = box.y + box.height - text * 1.4
  const half = (top + bottom) / 2
  const wire = unit * 1.7
  const perOhm = (middle - left) / 12
  const near = left + (middle - left) * 0.24
  const shuntPer = (bottom - top) / 20
  const arrow = text * 2.3
  const flow = (path: [number, number][], current: number) => (
    // Electrons run against the arrows.
    <ChargeFlow path={line(...path)} current={unknown ? 0 : -current} speedPerAmp={text * 1.3} spacing={text * 1.1} radius={unit * 0.95} running={running} />
  )
  const name = unknown ? `${title}: not shown yet` : `${title}: ${amps(currents.series)} through the 6 ohm coil, ${amps(currents.shunt)} through the 12 ohm coil, ${amps(currents.out)} ${currents.out < -1e-9 ? 'in' : 'out'} at the terminals`
  return (
    <g role="img" aria-label={name}>
      <rect {...box} rx={10} className={sum ? 'fill-[#1a4750] stroke-volt' : 'fill-chalk/8 stroke-bench-line'} strokeWidth={2} />
      <Label x={box.x + text * 0.8} y={box.y + text * 1.45} size={text} anchor="start">
        {title}
      </Label>

      <Wire width={wire} voltage={battery} points={line([left, half], [left, top], [near, top])} />
      <Wire width={wire} voltage={held} points={line([near + 6 * perOhm, top], [right, top])} />
      <Wire width={wire} voltage={held} points={line([middle, top], [middle, half - 6 * shuntPer])} />
      <Wire width={wire} points={line([middle, half + 6 * shuntPer], [middle, bottom])} />
      <Wire width={wire} points={line([left, half], [left, bottom], [right, bottom])} />
      <CoilGraphic x={near} y={top} radius={text * 0.62} perCm={perOhm} woundLength={6} liveLength={6} glow={unknown ? 0 : Math.min(0.5, Math.abs(currents.series) / 6)} />
      <g transform={`translate(${middle} ${half - 6 * shuntPer}) rotate(90)`}>
        <CoilGraphic x={0} y={0} radius={text * 0.62} perCm={shuntPer} woundLength={12} liveLength={12} glow={unknown ? 0 : Math.min(0.5, currents.shunt / 6)} />
      </g>
      {flow([[middle, bottom], [left, bottom], [left, top], [middle, top]], currents.series)}
      {flow([[middle, top], [middle, bottom]], currents.shunt)}
      {flow([[middle, top], [right, top]], currents.out)}
      {flow([[right, bottom], [middle, bottom]], currents.out)}

      {/* What is inside: a battery, or plain wire in its place */}
      {battery > 0 ? (
        <g>
          <rect x={left - text * 1.6} y={half - text * 1.05} width={text * 3.2} height={text * 2.1} rx={text * 0.3} fill="url(#m-brass)" className="stroke-bench" strokeWidth={1.5} />
          <text x={left} y={half + text * 0.36} fontSize={text} textAnchor="middle" className="fill-[#2b1704] font-mono font-bold">
            {battery} V
          </text>
        </g>
      ) : (
        <Label x={left + text * 0.7} y={half + text * 0.35} size={text * 0.9} tone="quiet" anchor="start">
          off
        </Label>
      )}
      <Label x={near + 3 * perOhm} y={top + text * 1.9} size={text * 0.9} tone="R" figure>
        6 Ω
      </Label>
      <Label x={middle - text * 1.2} y={half + text * 1.35} size={text * 0.9} tone="R" figure anchor="end">
        12 Ω
      </Label>

      {[top, bottom].map((y) => (
        <circle key={y} cx={right} cy={y} r={unit * 2.2} fill="url(#m-brass)" className="stroke-bench" strokeWidth={1.5} />
      ))}
      <Label x={right + text * 0.5} y={half - text * 0.3} size={text} tone="V" figure anchor="end">
        {held} V
      </Label>

      {/* Currents, each written beside its arrow */}
      {[
        { value: currents.series, x: near + 3 * perOhm, y: top - text * 1.75, turn: 0 as const, tx: near + 3 * perOhm, ty: top - text * 2.85, anchor: 'middle' as const },
        { value: currents.out, x: (middle + right) / 2 + text * 0.4, y: top - text * 1.75, turn: 0 as const, tx: (middle + right) / 2 + text * 0.4, ty: top - text * 2.85, anchor: 'middle' as const },
        { value: currents.shunt, x: middle + text * 1.6, y: half - text * 0.7, turn: 90 as const, tx: middle + text * 0.85, ty: half + text * 1.9, anchor: 'start' as const },
      ].map(({ value, x, y, turn, tx, ty, anchor }, i) => (
        <g key={i}>
          {!unknown && <CurrentArrow x={x} y={y} length={arrow} turn={turn} amps={value} unit={unit * 0.8} />}
          <Label x={tx} y={ty} size={text} tone="I" figure anchor={anchor}>
            {unknown ? '?' : amps(value)}
          </Label>
        </g>
      ))}
    </g>
  )
}
