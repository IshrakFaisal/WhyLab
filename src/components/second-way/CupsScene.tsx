import { useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import type { SceneProps } from '../../lessons/second-way/way'
import { type Cups, heatOf, warmingOf } from '../../simulations/kvl/cups'
import { CELL_VOLTAGE, MAX_CELLS } from '../../simulations/ohms-law/bench'
import { formatQuantity } from '../../utils/format'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { type Point, stackTop } from '../bench/geometry'
import { Wire } from '../bench/Wire'
import { Label, line } from './shared'

const WIDE = { text: 20, battery: { x: 92, bottom: 352, cellWidth: 74, cellHeight: 28 }, wire: 8, top: 48, bottom: 404, cups: [300, 540, 780], right: 950, cup: { width: 190, top: 128, height: 168 }, coil: { radius: 19, perCm: 16 }, charge: { radius: 4.5, spacing: 26, speedPerAmp: 46 }, bars: { x: 40, y: 438, width: 920, height: 222 } }
const TALL = { text: 13, battery: { x: 32, bottom: 226, cellWidth: 34, cellHeight: 17 }, wire: 5, top: 46, bottom: 262, cups: [116, 218, 320], right: 388, cup: { width: 88, top: 88, height: 92 }, coil: { radius: 9, perCm: 7.4 }, charge: { radius: 2.8, spacing: 15, speedPerAmp: 27 }, bars: { x: 6, y: 280, width: 388, height: 184 } }
/** Longest bar, in joules: 12 V across the three shortest coils. */
const MOST = 960
const SHADES = ['#f4b93f', '#f08a3c', '#e8633a']

const joules = (value: number) => `${formatQuantity(Number(value.toFixed(1)))} J`

export function CupsScene({ settings, hide, twin, tall, running }: SceneProps<Cups>) {
  const l = tall ? TALL : WIDE
  const { given, cups, charge } = heatOf(settings)
  const ohms = [settings.one, settings.two, settings.three] as const
  const { top, bottom, cup, coil, text, battery } = l
  const current = charge / 60
  const coilY = cup.top + cup.height * 0.62
  const stack = stackTop({ battery }, settings.cells)
  const hidden = (i: number) => hide === 'all' || (hide === 'result' && i === 2)

  const path: Point[] = line([battery.x, battery.bottom], [battery.x, bottom], [l.right, bottom], [l.right, top])
  const wires: Point[][] = []
  let from: Point[] = line([battery.x, stack], [battery.x, top])
  l.cups.forEach((x, i) => {
    const half = (ohms[i]! * coil.perCm) / 2
    wires.push([...from, ...line([x - half, top], [x - half, coilY])])
    from = line([x + half, coilY], [x + half, top])
  })
  wires.push([...from, ...line([l.right, top], [l.right, bottom], [battery.x, bottom], [battery.x, battery.bottom])])
  ;[2, 1, 0].forEach((i) => {
    const half = (ohms[i]! * coil.perCm) / 2
    const x = l.cups[i]!
    path.push(...line([x + half, top], [x + half, coilY], [x - half, coilY], [x - half, top]))
  })
  path.push(...line([battery.x, top], [battery.x, stack]))

  // The level falls by each coil's share, so the wire's tint follows it.
  const volts = [settings.cells * CELL_VOLTAGE]
  cups.forEach((heat) => volts.push(volts.at(-1)! - heat / charge))

  return (
    <>
      {l.cups.map((x, i) => (
        <Cup key={i} x={x} {...cup} text={text} name={`Cup ${i + 1}`} ohms={ohms[i]!} heat={cups[i]!} hidden={hidden(i)} />
      ))}
      {wires.map((points, i) => (
        <Wire key={i} width={l.wire} voltage={Math.max(0, volts[i]!)} points={points} />
      ))}
      {l.cups.map((x, i) => (
        <CoilGraphic key={i} x={x - (ohms[i]! * coil.perCm) / 2} y={coilY} {...coil} woundLength={ohms[i]!} liveLength={ohms[i]!} glow={hidden(i) ? 0 : Math.min(0.5, cups[i]! / 900)} />
      ))}
      <ChargeFlow {...l.charge} path={path} current={current} running={running} />
      <CellStack layout={{ battery }} cells={Math.min(MAX_CELLS, settings.cells)} />
      <Shares box={l.bars} text={text} given={given} cups={cups} charge={charge} hide={hide} twin={twin} />
    </>
  )
}

interface CupProps {
  x: number
  width: number
  top: number
  height: number
  text: number
  name: string
  ohms: number
  heat: number
  hidden: boolean
}

function Cup({ x, width, top, height, text, name, ohms, heat, hidden }: CupProps) {
  const instant = useReducedMotion()
  const warmth = useSmoothed(hidden ? 0 : Math.min(1, heat / 700), instant)
  const left = x - width / 2
  const level = top + height * 0.24
  const colour = `color-mix(in oklab, #e8633a ${Math.round(warmth * 100)}%, #1f6fae)`
  return (
    <g role="img" aria-label={`${name}, ${ohms} ohms: ${hidden ? 'heat not shown' : `${Math.round(heat)} joules, ${warmingOf(heat).toFixed(2)} degrees warmer`}`}>
      <path d={`M${left + 4} ${level}H${left + width - 4}L${left + width * 0.93} ${top + height}H${left + width * 0.07}Z`} style={{ fill: colour }} />
      <path d={`M${left} ${top}L${left + width * 0.06} ${top + height}H${left + width * 0.94}L${left + width} ${top}`} fill="none" stroke="#b9d3d6" strokeWidth={text * 0.2} strokeLinejoin="round" strokeLinecap="round" />
      <text x={x} y={top + height - text * 0.5} fontSize={text} textAnchor="middle" className="fill-white font-mono font-medium">
        {hidden ? '?' : `+${warmingOf(heat).toFixed(2)} °C`}
      </text>
      <Label x={x} y={top + height + text * 1.35} size={text} tone="V" figure>
        {hidden ? '? J' : joules(heat)}
      </Label>
    </g>
  )
}

/** The battery's energy above the cups' heat, laid end to end. */
function Shares({ box, text, given, cups, charge, hide, twin }: Pick<SceneProps, 'hide' | 'twin'> & { box: { x: number; y: number; width: number; height: number }; text: number; given: number; cups: readonly number[]; charge: number }) {
  const instant = useReducedMotion()
  const shown = [useSmoothed(cups[0]!, instant), useSmoothed(cups[1]!, instant), useSmoothed(cups[2]!, instant)]
  const inset = text * 0.9
  const unit = (box.width - inset * 2) / MOST
  const thick = box.height * 0.2
  const [first, second] = [box.y + text * 1.9, box.y + text * 1.9 + thick + text * 2.1]
  const visible = shown.map((heat, i) => (hide === 'result' && i === 2 ? 0 : heat))
  const volts = (heat: number) => `${formatQuantity(Number((heat / charge).toFixed(2)))} V`
  const all = hide === 'all'
  let at = box.x + inset
  return (
    <g role="img" aria-label={all ? 'Energy bars: not shown yet' : `Energy bars: the battery gave ${Math.round(given)} joules. The cups got ${cups.map((heat, i) => (hide && i === 2 ? 'an unknown amount' : Math.round(heat))).join(', ')}.`}>
      <rect {...box} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
      <Label x={box.x + inset} y={first - text * 0.5} size={text} anchor="start">
        {all ? 'The battery gave: ?' : `The battery gave ${joules(given)}${twin ? ` ÷ ${formatQuantity(Number(charge.toFixed(1)))} C = ${volts(given)}` : ''}`}
      </Label>
      {!all && <rect x={box.x + inset} y={first} width={(shown[0]! + shown[1]! + shown[2]!) * unit} height={thick} rx={4} fill="url(#m-brass)" />}
      <Label x={box.x + inset} y={second - text * 0.5} size={text} anchor="start">
        {all ? 'The cups got: ?' : `The cups got ${hide ? `${joules(cups[0]!)} + ${joules(cups[1]!)} + ?` : cups.map(joules).join(' + ')}`}
      </Label>
      {!all &&
        visible.map((heat, i) => {
          const start = at
          const width = heat * unit
          at += width
          if (width < 3) return null
          return (
            <g key={i}>
              <rect x={start} y={second} width={width - 2} height={thick} rx={4} fill={SHADES[i]} />
              {width > text * 1.4 && (
                <text x={start + width / 2} y={second + thick / 2 + text * 0.34} fontSize={text} textAnchor="middle" className="fill-bench font-semibold">
                  {twin && width > text * 4 ? volts(cups[i]!) : i + 1}
                </text>
              )}
            </g>
          )
        })}
      {hide === 'result' && <rect x={at + 2} y={second} width={text * 3} height={thick} rx={4} fill="none" className="stroke-chalk-muted" strokeWidth={2} strokeDasharray="5 5" />}
      {!hide && <path d={`M${at - 1} ${first - 4}v${thick + 8}M${at - 1} ${second - 4}v${thick + 8}`} className="stroke-chalk" strokeWidth={3} />}
      {twin && (
        <Label x={box.x + inset} y={second + thick + text * 1.5} size={text * 0.95} tone="V" anchor="start" figure>
          {`${volts(given)} = ${cups.map(volts).join(' + ')}`}
        </Label>
      )}
    </g>
  )
}
