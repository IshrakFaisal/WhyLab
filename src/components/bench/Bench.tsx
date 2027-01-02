import { useMemo, useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import {
  type BenchSettings,
  CELL_VOLTAGE,
  COIL_LENGTH,
  MAX_CELLS,
  readBench,
} from '../../simulations/ohms-law/bench'
import { formatCurrent, formatResistance } from '../../utils/format'
import { CellStack } from './CellStack'
import { ChargeFlow } from './ChargeFlow'
import { CoilGraphic } from './CoilGraphic'
import { contactX, electronPath, glowAt, stackTop, TALL, WIDE } from './geometry'
import { type Focus, InsideWire } from './InsideWire'
import { LengthTag } from './LengthTag'
import { KnifeSwitch } from './KnifeSwitch'
import { Meter } from './Meter'
import { MotionButton, Stage } from './Stage'
import { SlidingContact } from './SlidingContact'
import { voltageColour, Wire } from './Wire'

export interface Unlocked {
  cells?: boolean
  length?: boolean
  closed?: boolean
}

interface Props {
  settings: BenchSettings
  onChange: (changes: Partial<BenchSettings>) => void
  unlocked: Unlocked
  /** Show resistance beside the coil length. Off until the student has discovered it. */
  showOhms?: boolean
  focus?: Focus
  hints?: boolean
}

/** The circuit students handle: battery cells, switch, sliding contact, meters and a view inside the wire. */
export function Bench({ settings, onChange, unlocked, showOhms = false, focus = null, hints = false }: Props) {
  const tall = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !paused && !reducedMotion

  const layout = tall ? TALL : WIDE
  const reading = readBench(settings)
  const length = useSmoothed(settings.length, reducedMotion)
  const cells = useSmoothed(settings.cells, reducedMotion)
  const voltage = useSmoothed(reading.voltage, reducedMotion)
  const current = useSmoothed(reading.current, reducedMotion)

  const { coil, rod, topWire, rightWire, leftWire, battery, batteryReturn, voltmeter, strip, text } = layout
  const path = useMemo(() => electronPath(layout, length, cells), [layout, length, cells])
  const contact = contactX(layout, length)
  const wireWidth = tall ? 5 : 8
  const supply = cells * CELL_VOLTAGE
  const slopeBase = coil.y - coil.radius - 6
  const slopeTop = slopeBase - (voltage / (MAX_CELLS * CELL_VOLTAGE)) * layout.slopeHeight
  const zoom = coil.x + coil.perCm * 1.5

  return (
    <Stage
      layout={layout}
      label="Circuit bench"
      canvas={<InsideWire current={reading.current} voltsPerCm={reading.voltsPerCm} focus={focus} running={running} />}
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
      caption={<WireKey />}
    >
      {/* Magnified view of the wire */}
      <path
        d={`M${zoom - coil.radius * 0.5} ${coil.y + coil.radius}L${strip.x + 10} ${strip.y}H${strip.x + strip.width - 10}L${zoom + coil.radius * 0.5} ${coil.y + coil.radius}Z`}
        className="fill-chalk"
        opacity={0.045}
      />
      <rect {...strip} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />

      {/* Wires, tinted by voltage */}
      <Wire
        width={wireWidth}
        points={[
          { x: battery.x, y: battery.bottom },
          { x: battery.x, y: batteryReturn },
          { x: leftWire, y: batteryReturn },
          { x: leftWire, y: coil.y },
          { x: coil.x, y: coil.y },
        ]}
      />
      <Wire
        width={wireWidth}
        voltage={voltage}
        points={[
          { x: layout.switchEnd, y: topWire },
          { x: rightWire, y: topWire },
          { x: rightWire, y: rod },
          { x: contactX(layout, COIL_LENGTH.min) - layout.knob, y: rod },
        ]}
      />
      <Wire
        width={wireWidth}
        voltage={supply}
        points={[
          { x: layout.switchStart, y: topWire },
          { x: battery.x, y: topWire },
          { x: battery.x, y: stackTop(layout, cells) },
        ]}
      />
      <path
        d={`M${voltmeter.x - layout.meterRadius} ${voltmeter.y}H${(leftWire + coil.x) / 2}V${coil.y}M${voltmeter.x} ${voltmeter.y + layout.meterRadius}C${voltmeter.x} ${rod - layout.knob * 0.6} ${contact} ${voltmeter.y + layout.meterRadius} ${contact} ${rod - layout.knob * 0.4}`}
        fill="none"
        className="stroke-wire"
        strokeWidth={tall ? 1.6 : 2.5}
      />

      <CoilGraphic {...coil} liveLength={length} glow={glowAt(current)} />

      {/* Voltage along the coil, drawn as a slope */}
      <g aria-hidden="true">
        <path
          d={`M${coil.x} ${slopeBase}L${contact} ${slopeTop}V${slopeBase}Z`}
          className="fill-volt"
          opacity={focus === 'push' ? 0.5 : 0.22}
        />
        <path
          d={`M${coil.x} ${slopeBase}L${contact} ${slopeTop}`}
          className="stroke-volt"
          strokeWidth={focus === 'push' ? 4 : 2}
          strokeLinecap="round"
        />
        {focus === 'push' && (
          <text x={coil.x - 4} y={slopeBase - 8} fontSize={text.small} className="fill-volt" textAnchor="middle">
            0 V
          </text>
        )}
      </g>

      <ChargeFlow path={path} current={current} running={running} {...layout.charge} />

      {/* Coil length */}
      <g aria-hidden="true" fontSize={text.small} className="fill-chalk-muted">
        {Array.from({ length: COIL_LENGTH.max + 1 }, (_, cm) => (
          <line
            key={cm}
            x1={coil.x + cm * coil.perCm}
            x2={coil.x + cm * coil.perCm}
            y1={coil.y + coil.radius + 9}
            y2={coil.y + coil.radius + (cm % 5 ? 14 : 19)}
            className="stroke-chalk-muted"
            strokeWidth={cm <= length ? 2 : 1}
            opacity={cm <= length ? 1 : 0.5}
          />
        ))}
        <LengthTag
          x={contact}
          y={coil.y + coil.radius + 36}
          size={text.normal}
          max={layout.width - 4}
          label={`${settings.length} cm${showOhms ? ` · ${formatResistance(reading.resistance)} Ω` : ''}`}
        />
      </g>

      <CellStack
        layout={layout}
        cells={settings.cells}
        onChange={unlocked.cells ? (next) => onChange({ cells: next }) : undefined}
        hint={hints}
      />
      <rect
        x={battery.x - battery.cellWidth * 0.2}
        y={stackTop(layout, cells) - 5}
        width={battery.cellWidth * 0.4}
        height={7}
        rx={2}
        style={{ fill: voltageColour(supply) }}
      />
      <KnifeSwitch
        start={layout.switchStart}
        end={layout.switchEnd}
        y={topWire}
        scale={tall ? 0.7 : 1}
        closed={settings.closed}
        onToggle={unlocked.closed ? () => onChange({ closed: !settings.closed }) : undefined}
        hint={hints || (unlocked.closed && !unlocked.cells && !unlocked.length)}
      />
      <Meter {...layout.ammeter} radius={layout.meterRadius} shown={current} max={4} unit="A" name="Ammeter" reading={formatCurrent(reading.current)} />
      <Meter {...voltmeter} radius={layout.meterRadius} shown={voltage} max={12} unit="V" name="Voltmeter" reading={reading.voltage.toFixed(1)} />
      <SlidingContact
        layout={layout}
        length={settings.length}
        shownLength={length}
        onChange={unlocked.length ? (next) => onChange({ length: next }) : undefined}
        hint={hints}
      />
    </Stage>
  )
}

/** Explains the magnified view. */
export function WireKey() {
  const item = 'flex items-center gap-1.5'
  return (
    <>
      <span className="font-medium text-chalk">Inside the wire, magnified</span>
      <span className={item}>
        <span className="size-2 rounded-full bg-amp" /> electrons
      </span>
      <span className={item}>
        <span className="grid size-4 place-items-center rounded-full bg-[#4e7076] text-xs leading-none text-chalk">+</span>{' '}
        metal atoms
      </span>
      <span className={item}>
        <svg viewBox="0 0 20 8" className="w-5" aria-hidden="true">
          <path d="M0 4h14" className="stroke-volt" strokeWidth="2" />
          <path d="M20 4l-7-4v8z" className="fill-volt" />
        </svg>{' '}
        push on electrons
      </span>
      <span>Illustration, not to scale</span>
    </>
  )
}
