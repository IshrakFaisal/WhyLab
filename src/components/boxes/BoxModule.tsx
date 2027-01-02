import { useSmoothed } from '../../hooks/useSmoothed'
import { type BoxSettings, type Build, connected, formatVolts } from '../../lessons/thevenin/readings'
import { readPanel, readSteady, type Steady } from '../../simulations/norton/box'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { type BoxReading, LOAD, type Network, readHotNetwork, readNetwork, readStandIn, type StandIn, theveninOf } from '../../simulations/thevenin/box'
import { formatCurrent } from '../../utils/format'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt } from '../bench/geometry'
import { KnifeSwitch } from '../bench/KnifeSwitch'
import { LengthTag } from '../bench/LengthTag'
import { Meter } from '../bench/Meter'
import { SlidingContact } from '../bench/SlidingContact'
import { Wire } from '../bench/Wire'
import { BuildInside, NetworkInside, SealedFront } from './Inside'
import { corners, type ModuleLayout } from './layout'
import { PanelInside, SteadyInside } from './SteadyInside'

export type Contents =
  | { kind: 'network'; network: Network }
  | { kind: 'build'; build: Build }
  /** A battery with one coil, wound from tungsten. */
  | { kind: 'hot'; network: Network }
  | { kind: 'stand-in'; standIn: StandIn }
  | { kind: 'steady'; steady: Steady }
  | { kind: 'panel' }

/** What a student can change inside a box: a battery or a steady source, and the coil. */
export type BuildChanges = Partial<Build & Steady>

export interface BoxView {
  name: string
  contents: Contents
  /** Nothing shows from outside. */
  sealed?: boolean
  /** Written on a sealed box. */
  note?: string
  /** Its source and coil can be changed on the bench. */
  editable?: boolean
}

export function readBox(contents: Contents, load: number | null): BoxReading {
  switch (contents.kind) {
    case 'network':
      return readNetwork(contents.network, load)
    case 'hot':
      return readHotNetwork(contents.network, load)
    case 'build':
      return readStandIn({ voltage: contents.build.cells * CELL_VOLTAGE, resistance: contents.build.coil }, load)
    case 'stand-in':
      return readStandIn(contents.standIn, load)
    case 'steady':
      return readSteady(contents.steady, load)
    case 'panel':
      return readPanel(load)
  }
}

/** Between the terminals, with every source switched off. */
function resistanceOf(contents: Contents): number {
  switch (contents.kind) {
    case 'network':
      return theveninOf(contents.network).resistance
    case 'build':
      return contents.build.coil
    case 'steady':
      return contents.steady.coil
    default:
      return 0
  }
}

interface Props {
  layout: ModuleLayout
  view: BoxView
  settings: BoxSettings
  onLoad?: (load: number) => void
  onToggle?: () => void
  onBuild?: (changes: BuildChanges) => void
  /** Loads the contact can reach. */
  range: typeof LOAD
  blind: boolean
  batteryOut: boolean
  running: boolean
  instant: boolean
  hints: boolean
}

/** A box, with a voltmeter on its terminals and a load it can be connected to. */
export function BoxModule({ layout, view, settings, onLoad, onToggle, onBuild, range, blind, batteryOut, running, instant, hints }: Props) {
  const { box, top, bottom, voltmeter, ammeter, load, rightWire, wire, text } = layout
  const { name, contents, sealed = false } = view
  const reading = batteryOut ? { voltage: 0, current: 0, source: 0, watts: 0 } : readBox(contents, connected(settings))
  const voltage = useSmoothed(reading.voltage, instant)
  const current = useSmoothed(reading.current, instant)
  const source = useSmoothed(reading.source, instant)
  const length = useSmoothed(settings.load, instant)
  const edge = box.x + box.width
  const contact = load.x + length * load.perCm
  const meter = { unit: 'V' as const, max: 18, shown: voltage, name: `${name} voltage`, reading: formatVolts(reading.voltage) }
  const ohms = batteryOut ? resistanceOf(contents) : 0

  /** From the bottom terminal, through the load, to the top terminal: the way electrons go. */
  const outside: [number, number][] = [
    [contact, bottom],
    [contact, load.rod],
    [rightWire, load.rod],
    [rightWire, top],
  ]
  const inside = { layout, source, current, voltage, running, batteryOut, outside }

  return (
    <g>
      <rect {...box} y={box.y + wire} rx={12} fill="#000" opacity={0.3} />
      <rect {...box} rx={12} fill="url(#m-case)" className="stroke-bench-line" strokeWidth={2} />
      <text x={box.x + 2} y={box.y - text.title * 0.45} fontSize={text.title} className="fill-chalk font-semibold">
        {name}
      </text>

      <Wire width={wire} voltage={voltage} points={corners([edge, top], [layout.switch.start, top])} />
      <Wire width={wire} voltage={settings.closed ? voltage : 0} points={corners([layout.switch.end, top], [rightWire, top], [rightWire, load.rod], [load.x + load.perCm * (range.min - 0.6), load.rod])} />
      <Wire width={wire} points={corners([edge, bottom], [load.x, bottom])} />
      <path d={`M${voltmeter.x} ${top}V${bottom}`} className="fill-none stroke-chalk-muted" strokeWidth={wire * 0.25} />
      <CoilGraphic x={load.x} y={bottom} radius={load.radius} perCm={load.perCm} liveLength={length} woundLength={LOAD.max} glow={settings.load === 0 ? 0 : glowAt(current)} />

      {sealed ? (
        <>
          <SealedFront layout={layout} name={name} note={view.note} />
          <ChargeFlow {...layout.charge} path={corners([edge, bottom], ...outside, [edge, top])} current={current} running={running} />
        </>
      ) : contents.kind === 'network' ? (
        <NetworkInside {...inside} network={contents.network} />
      ) : contents.kind === 'build' ? (
        <BuildInside {...inside} build={contents.build} onBuild={onBuild} instant={instant} name={name} />
      ) : contents.kind === 'steady' ? (
        <SteadyInside {...inside} steady={contents.steady} onBuild={onBuild} instant={instant} name={name} />
      ) : contents.kind === 'panel' ? (
        <PanelInside {...inside} />
      ) : (
        contents.kind === 'hot' && <BuildInside {...inside} build={{ cells: contents.network.cells, coil: contents.network.series }} instant={instant} name={name} tungsten />
      )}
      {[top, bottom].map((y) => (
        <circle key={y} cx={edge} cy={y} r={wire * 1.15} fill="url(#m-brass)" className="stroke-bench" strokeWidth={wire * 0.25} />
      ))}

      {batteryOut ? (
        <Meter {...voltmeter} unit="Ω" max={18} shown={ohms} name={`${name} resistance`} reading={formatVolts(ohms)} />
      ) : (
        <Meter {...voltmeter} {...meter} broken={blind} />
      )}
      <Meter x={ammeter.x} y={top} radius={ammeter.radius} max={4} unit="A" shown={current} name={`${name} current`} reading={formatCurrent(reading.current)} broken={blind} />
      <KnifeSwitch {...layout.switch} y={top} name={`${name} switch`} closed={settings.closed} onToggle={onToggle} hint={onToggle !== undefined} />
      <g aria-hidden="true">
        <LengthTag x={contact} y={bottom + load.radius + layout.tagGap} size={text.normal} max={layout.width - 4} label={`${settings.load} Ω`} />
      </g>
      <SlidingContact
        layout={{ coil: { x: load.x, y: bottom, radius: load.radius, perCm: load.perCm }, rod: load.rod, knob: load.knob }}
        length={settings.load}
        shownLength={length}
        range={range}
        name={`${name} load`}
        onChange={onLoad}
        hint={hints}
      />
    </g>
  )
}

