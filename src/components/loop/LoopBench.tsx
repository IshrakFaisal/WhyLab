import { useMemo, useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import { changesOf, formatChange, formatVolts, type Signs } from '../../lessons/kvl/readings'
import type { Unlocked } from '../../lessons/kvl/lesson'
import { LOOP_COIL, type LoopSettings, readLoop, type Three } from '../../simulations/kvl/loop'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { formatCurrent } from '../../utils/format'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt, type Point, stackTop } from '../bench/geometry'
import { KnifeSwitch } from '../bench/KnifeSwitch'
import { LengthTag } from '../bench/LengthTag'
import { Meter } from '../bench/Meter'
import { SlidingContact } from '../bench/SlidingContact'
import { MotionButton, Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'
import { Landscape } from './Landscape'
import { TALL_LOOP, WIDE_LOOP } from './layout'

interface Props {
  settings: LoopSettings
  onChange: (changes: Partial<LoopSettings>) => void
  unlocked: Unlocked
  /** Hidden until the student has measured the gap, so the landscape does not give it away. */
  landscape?: 'shown' | 'hidden'
  /** Rises and drops as the student has judged them. Left out, the landscape shows the true ones. */
  signs?: Signs
  reversed?: boolean
  /** Label the levels as energy for each coulomb, which is the same number. */
  energy?: boolean
  hints?: boolean
}

/** How far round the loop each part is, from the battery's positive end. */
const TRUE_SIGNS: Signs = [1, -1, -1, -1]
const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))

/** Three coils in a chain, a voltmeter on every part, and the voltage drawn as height below. */
export function LoopBench({ settings, onChange, unlocked, landscape = 'shown', signs, reversed = false, energy = false, hints = false }: Props) {
  const tall = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !paused && !reducedMotion
  const layout = tall ? TALL_LOOP : WIDE_LOOP
  const { battery, batteryReturn, rightWire, rod, row, coil, coilSpan, meterY, batteryMeter, ammeter, strip, wire, switchStart, switchEnd } = layout

  const reading = readLoop(settings)
  const instant = reducedMotion
  const current = useSmoothed(reading.current, instant)
  const cells = useSmoothed(settings.cells, instant)
  const gap = useSmoothed(reading.gap, instant)
  const drops: Three<number> = [useSmoothed(reading.drops[0], instant), useSmoothed(reading.drops[1], instant), useSmoothed(reading.drops[2], instant)]
  const lengths: Three<number> = [useSmoothed(settings.coils[0], instant), useSmoothed(settings.coils[1], instant), useSmoothed(settings.coils[2], instant)]
  const supply = cells * CELL_VOLTAGE
  const hidden = landscape === 'hidden'

  const parts = ([0, 1, 2] as const).map((i) => {
    const start = coil.starts[i]
    return { i, start, end: start + coilSpan, contact: start + lengths[i] * coil.perCm, before: supply - drops.slice(0, i).reduce((a, b) => a + b, 0) }
  })
  const levelAfter = (i: number) => Math.max(0, parts[i]!.before - drops[i]!)

  const [contact1, contact2, contact3] = parts.map((p) => p.contact) as [number, number, number]
  const electrons = useMemo(() => {
    const [a, b, c] = coil.starts
    const over = (start: number, contact: number): [number, number][] => [[start + coilSpan, row], [start + coilSpan, rod], [contact, rod], [contact, row]]
    return corners(
      [battery.x, battery.bottom],
      [battery.x, batteryReturn],
      [rightWire, batteryReturn],
      [rightWire, row],
      ...over(c, contact3),
      ...over(b, contact2),
      ...over(a, contact1),
      [battery.x, row],
      [battery.x, stackTop(layout, cells)],
    )
  }, [layout, battery, batteryReturn, rightWire, row, rod, coil, coilSpan, contact1, contact2, contact3, cells])

  const changes = changesOf(signs ?? TRUE_SIGNS, { supply, drops })
  const exact = changesOf(signs ?? TRUE_SIGNS, reading)
  const unit = energy ? 'J' : 'V'
  const label = (i: number) => (Math.abs(exact[i]!) < 0.005 ? undefined : `${formatChange(reversed && !signs ? -exact[i]! : exact[i]!)}${tall ? '' : ` ${unit}`}`)
  const stretches = [
    { from: battery.x - battery.cellWidth * 0.3, to: battery.x + battery.cellWidth * 0.3, change: changes[0]!, label: label(0) },
    ...parts.map(({ i, start, contact }) => ({ from: start, to: contact, change: changes[i + 1]!, label: label(i + 1) })),
    { from: switchStart, to: switchEnd, change: -gap, label: reading.gap > 0 ? `−${formatVolts(reading.gap)}${tall ? '' : ` ${unit}`}` : undefined },
  ]

  const text = { fontSize: layout.text.normal, className: 'fill-chalk font-medium', 'aria-hidden': true }
  const lead = { fill: 'none', className: 'stroke-chalk-muted', strokeWidth: tall ? 1.3 : 2, strokeLinejoin: 'round' as const }
  const meter = { radius: layout.meterRadius, max: 12, unit: 'V' as const }
  const gapX = (switchStart + switchEnd) / 2
  const aside = layout.meterRadius + (tall ? 4 : 8)

  return (
    <Stage
      layout={layout}
      label="Circuit with three coils in a chain"
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
      caption={
        <>
          <span className="font-medium text-chalk">{energy ? 'Energy of one coulomb along the loop' : 'Voltage along the loop, drawn as height'}</span>
          <span>Left and right edges are the same point</span>
        </>
      }
    >
      <rect {...strip} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />

      <Wire width={wire} points={corners([battery.x, battery.bottom], [battery.x, batteryReturn], [rightWire, batteryReturn], [rightWire, row], [switchEnd, row])} />
      <Wire width={wire} voltage={supply} points={corners([battery.x, stackTop(layout, cells)], [battery.x, row], [coil.starts[0], row])} />
      {parts.map(({ i, start, end }) => (
        <g key={i}>
          <Wire width={wire} voltage={levelAfter(i)} points={corners([start + coil.perCm - layout.knob * 0.4, rod], [end, rod], [end, row], [i < 2 ? coil.starts[i + 1]! : switchStart, row])} />
          <CoilGraphic x={start} y={row} radius={coil.radius} perCm={coil.perCm} woundLength={LOOP_COIL.max} liveLength={lengths[i]} glow={glowAt(current)} />
        </g>
      ))}
      <ChargeFlow {...layout.charge} path={electrons} current={current} running={running} />

      {/* Voltmeter leads: one each side of the part they measure. */}
      <path d={`M${batteryMeter.lead} ${row}V${tall ? batteryMeter.y : batteryMeter.y}H${batteryMeter.x}V${batteryReturn}`} {...lead} />
      {parts.map(({ i, start, end }) => (
        <path key={i} d={`M${start - wire} ${row}V${meterY}H${end}V${row}`} {...lead} />
      ))}
      {!hidden && <path d={`M${switchStart - wire * 1.4} ${row}V${meterY}H${switchEnd + wire * 1.4}V${row}`} {...lead} />}

      <CellStack layout={layout} cells={settings.cells} onChange={unlocked.cells ? (next) => onChange({ cells: next }) : undefined} />
      <KnifeSwitch
        start={switchStart}
        end={switchEnd}
        y={row}
        scale={layout.switchScale}
        closed={settings.closed}
        onToggle={unlocked.closed ? () => onChange({ closed: !settings.closed }) : undefined}
        hint={unlocked.closed}
      />

      <Meter {...meter} x={batteryMeter.x} y={batteryMeter.y} shown={supply} name="Battery voltage" reading={formatVolts(reading.supply)} />
      <text x={batteryMeter.x + (tall ? aside : 8)} y={batteryMeter.y + (tall ? 5 : layout.meterRadius + 20)} {...text}>
        Battery
      </text>
      <Meter {...ammeter} radius={layout.meterRadius} max={4} unit="A" shown={current} name="Current" reading={formatCurrent(reading.current)} />
      <text x={ammeter.x + aside} y={ammeter.y - wire - 6} {...text}>
        Current
      </text>
      <Meter {...meter} x={gapX} y={meterY} shown={gap} name="Switch voltage" reading={formatVolts(reading.gap)} broken={hidden} />
      <text x={gapX} y={meterY + layout.meterRadius + layout.text.normal} textAnchor="middle" {...text}>
        Switch
      </text>

      {parts.map(({ i, start, end, contact }) => (
        <g key={i}>
          <Meter {...meter} x={(start - wire + end) / 2} y={meterY} shown={drops[i]!} name={`Coil ${i + 1} voltage`} reading={formatVolts(reading.drops[i]!)} />
          <text x={(start - wire + end) / 2} y={meterY + layout.meterRadius + layout.text.normal} textAnchor="middle" {...text}>
            Coil {i + 1}
          </text>
          <g aria-hidden="true">
            <LengthTag x={contact} y={row + coil.radius + layout.tagGap} size={layout.text.normal} max={end - 4} label={`${settings.coils[i]} Ω`} />
          </g>
          <SlidingContact
            layout={{ coil: { x: start, y: row, radius: coil.radius, perCm: coil.perCm }, rod, knob: layout.knob }}
            length={settings.coils[i]!}
            shownLength={lengths[i]}
            range={LOOP_COIL}
            name={`Coil ${i + 1} contact`}
            onChange={unlocked.coils[i] ? (next) => onChange({ coils: settings.coils.map((cm, n) => (n === i ? next : cm)) as unknown as Three<number> }) : undefined}
            hint={hints}
          />
        </g>
      ))}

      {hidden ? (
        <text x={strip.x + strip.width / 2} y={strip.y + strip.height / 2} textAnchor="middle" fontSize={layout.text.normal} className="fill-chalk-muted">
          Measure the gap to see where the voltage is
        </text>
      ) : (
        <Landscape
          box={strip}
          stretches={stretches}
          reversed={reversed}
          text={layout.text.small}
          running={running}
          summary={`Voltage along the loop. ${exact.map((v, i) => `${i ? `Coil ${i}` : 'Battery'} ${formatChange(v)}`).join(', ')}, switch ${formatChange(-reading.gap)} volts.`}
        />
      )}
    </Stage>
  )
}
