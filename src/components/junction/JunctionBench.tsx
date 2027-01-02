import { useMemo, useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import { type JunctionSettings, readJunction } from '../../simulations/kcl/junction'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { formatCurrent } from '../../utils/format'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { contactX, glowAt, type Point, stackTop } from '../bench/geometry'
import { KnifeSwitch } from '../bench/KnifeSwitch'
import { LengthTag } from '../bench/LengthTag'
import { Meter } from '../bench/Meter'
import { SlidingContact } from '../bench/SlidingContact'
import { MotionButton, Stage } from '../bench/Stage'
import { Wire } from '../bench/Wire'
import { ForkStrip } from './ForkStrip'
import { TALL_FORK, WIDE_FORK } from './layout'

interface Props {
  settings: JunctionSettings
  onChange: (changes: Partial<JunctionSettings>) => void
  unlocked: Partial<Record<keyof JunctionSettings, boolean>>
  /** Show how much charge passes each second in the magnified fork. */
  counts?: boolean
  hints?: boolean
}

/** Two adjustable coils side by side, with a meter on every wire and a close-up of the fork. */
export function JunctionBench({ settings, onChange, unlocked, counts = false, hints = false }: Props) {
  const tall = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !paused && !reducedMotion

  const layout = tall ? TALL_FORK : WIDE_FORK
  const { battery, batteryReturn, topWire, rightWire, forkX, coil, first, second, strip, wire, joinSwitch } = layout
  const reading = readJunction(settings)
  const main = useSmoothed(reading.main, reducedMotion)
  const current1 = useSmoothed(reading.first, reducedMotion)
  const current2 = useSmoothed(reading.second, reducedMotion)
  const length1 = useSmoothed(settings.first, reducedMotion)
  const length2 = useSmoothed(settings.second, reducedMotion)
  const voltage = useSmoothed(reading.voltage, reducedMotion)
  const cells = useSmoothed(settings.cells, reducedMotion)
  const supply = cells * CELL_VOLTAGE

  const contact1 = contactX(layout, length1)
  const contact2 = contactX(layout, length2)
  const routes = useMemo(() => {
    const top = stackTop(layout, cells)
    return {
      main: corners([battery.x, battery.bottom], [battery.x, batteryReturn], [forkX, batteryReturn], [forkX, second.y]),
      first: corners([forkX, second.y], [forkX, first.y], [contact1, first.y], [contact1, first.rod], [rightWire, first.rod]),
      second: corners([forkX, second.y], [contact2, second.y], [contact2, second.rod], [rightWire, second.rod], [rightWire, first.rod]),
      returning: corners([rightWire, first.rod], [rightWire, topWire], [battery.x, topWire], [battery.x, top]),
    }
  }, [layout, battery, batteryReturn, forkX, first, second, contact1, contact2, rightWire, topWire, cells])

  const flow = { ...layout.charge, running }
  const label = { fontSize: layout.text.normal, className: 'fill-chalk font-medium', 'aria-hidden': true }
  const meter = { radius: layout.meterRadius, unit: 'A' as const }
  const switchScale = tall ? 0.62 : 0.9
  const branches = [
    { name: 'Branch 1', place: first, length: settings.first, shownLength: length1, current: current1, reading: reading.first, part: 'first' as const },
    { name: 'Branch 2', place: second, length: settings.second, shownLength: length2, current: current2, reading: reading.second, part: 'second' as const },
  ]

  return (
    <Stage
      layout={layout}
      label="Circuit with two branches"
      canvas={<ForkStrip main={reading.main} first={reading.first} second={reading.second} counts={counts} running={running} />}
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
      caption={
        <>
          <span className="font-medium text-chalk">The fork, magnified</span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amp" /> electrons
          </span>
          <span>Illustration, not to scale</span>
        </>
      }
    >
      <path
        d={`M${forkX - 14} ${second.y + 8}L${strip.x + 10} ${strip.y}H${strip.x + strip.width - 10}L${forkX + 14} ${second.y + 8}Z`}
        className="fill-chalk"
        opacity={0.045}
      />
      <rect {...strip} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />

      <Wire width={wire} points={corners([battery.x, battery.bottom], [battery.x, batteryReturn], [forkX, batteryReturn], [forkX, first.y], [coil.x, first.y])} />
      <Wire width={wire} points={corners([forkX, second.y], [joinSwitch.start, second.y])} />
      <Wire width={wire} points={corners([joinSwitch.end, second.y], [coil.x, second.y])} />
      <Wire width={wire} voltage={voltage} points={corners([layout.switchEnd, topWire], [rightWire, topWire], [rightWire, second.rod])} />
      {branches.map(({ part, place }) => (
        <Wire key={part} width={wire} voltage={voltage} points={corners([rightWire, place.rod], [coil.x + coil.perCm * 3 - layout.knob, place.rod])} />
      ))}
      <Wire width={wire} voltage={supply} points={corners([layout.switchStart, topWire], [battery.x, topWire], [battery.x, stackTop(layout, cells)])} />

      {branches.map(({ part, place, shownLength, current }) => (
        <CoilGraphic key={part} {...coil} y={place.y} liveLength={shownLength} glow={glowAt(current)} />
      ))}

      {/* Shared wires carry both branches' charge, so it moves fastest there. */}
      <ChargeFlow {...flow} path={routes.main} current={main} />
      <ChargeFlow {...flow} path={routes.first} current={current1} />
      <ChargeFlow {...flow} path={routes.second} current={current2} />
      <ChargeFlow {...flow} path={routes.returning} current={main} />
      <circle cx={forkX} cy={second.y} r={wire * 1.1} className="fill-chalk" />

      <CellStack layout={layout} cells={settings.cells} onChange={unlocked.cells ? (next) => onChange({ cells: next }) : undefined} />
      <KnifeSwitch
        start={layout.switchStart}
        end={layout.switchEnd}
        y={topWire}
        scale={switchScale}
        name="Main switch"
        closed={settings.closed}
        onToggle={unlocked.closed ? () => onChange({ closed: !settings.closed }) : undefined}
        hint={Boolean(unlocked.closed)}
      />
      <KnifeSwitch
        {...joinSwitch}
        y={second.y}
        name="Branch 2 switch"
        closed={settings.joined}
        onToggle={unlocked.joined ? () => onChange({ joined: !settings.joined }) : undefined}
        hint={Boolean(unlocked.joined)}
      />

      <Meter {...layout.mainMeter} {...meter} shown={main} max={8} name="Main current" reading={formatCurrent(reading.main)} />
      <Meter {...layout.returnMeter} {...meter} shown={main} max={8} name="Return current" reading={formatCurrent(reading.returning)} />
      <text x={layout.mainMeter.x} y={layout.mainMeter.y + layout.meterRadius + layout.text.normal} textAnchor="middle" {...label}>
        Main
      </text>
      <text x={layout.returnMeter.x} y={layout.returnMeter.y + layout.meterRadius + layout.text.normal} textAnchor="middle" {...label}>
        Return
      </text>
      {branches.map(({ name, place, current, reading: amps, part, length, shownLength }) => (
        <g key={part}>
          <text x={layout.branchMeterX} y={place.rod + layout.meterRadius + layout.text.normal} textAnchor="middle" {...label}>
            {name}
          </text>
          <Meter x={layout.branchMeterX} y={place.rod} {...meter} shown={current} max={4} name={`${name} current`} reading={formatCurrent(amps)} />
          <g aria-hidden="true">
            <LengthTag
              x={contactX(layout, shownLength)}
              y={place.y + coil.radius + layout.tagGap}
              size={layout.text.normal}
              max={layout.width - 4}
              label={`${length} Ω`}
            />
          </g>
          <SlidingContact
            layout={{ coil: { ...coil, y: place.y }, rod: place.rod, knob: layout.knob }}
            length={length}
            shownLength={shownLength}
            name={`${name} contact`}
            onChange={unlocked[part] ? (next) => onChange({ [part]: next }) : undefined}
            hint={hints}
          />
        </g>
      ))}
    </Stage>
  )
}

const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))
