import { useSmoothed } from '../../hooks/useSmoothed'
import type { Build } from '../../lessons/thevenin/readings'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { HIDDEN_COIL, type Network } from '../../simulations/thevenin/box'
import { formatQuantity } from '../../utils/format'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { CoilGraphic } from '../bench/CoilGraphic'
import { glowAt, stackTop } from '../bench/geometry'
import { LengthTag } from '../bench/LengthTag'
import { SlidingContact } from '../bench/SlidingContact'
import { Wire } from '../bench/Wire'
import { corners, type ModuleLayout } from './layout'

export interface InsideProps {
  layout: ModuleLayout
  /** Out of the battery, in amperes. */
  source: number
  /** Through the load. */
  current: number
  /** Across the terminals. */
  voltage: number
  running: boolean
  batteryOut: boolean
  /** The electrons' route through the load, from the bottom wire to the top wire. */
  outside: [number, number][]
}

const stack = ({ battery }: ModuleLayout, cellHeight: number) => ({
  battery: { x: battery.x, bottom: battery.bottom, cellWidth: battery.width, cellHeight },
})

/** A lid with screws: nothing inside can be seen. */
export function SealedFront({ layout, name, note }: { layout: ModuleLayout; name: string; note?: string }) {
  const { box, text } = layout
  const inset = text.normal * 0.9
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  return (
    <g role="img" aria-label={note ? `${name}, sealed, labelled ${note}` : `${name}, sealed`}>
      <rect x={box.x + 5} y={box.y + 5} width={box.width - 10} height={box.height - 10} rx={9} fill="url(#m-steel)" stroke="#89a2a4" strokeWidth={1.5} />
      {[box.x + inset, box.x + box.width - inset].map((x) =>
        [box.y + inset, box.y + box.height - inset].map((y) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${(x + y) % 90})`}>
            <circle r={text.small * 0.36} fill="url(#m-brass)" />
            <path d={`M${-text.small * 0.26} 0H${text.small * 0.26}`} className="stroke-[#5d3a18]" strokeWidth={text.small * 0.11} />
          </g>
        )),
      )}
      {note ? (
        <text x={centre.x} y={centre.y + text.title * 0.35} textAnchor="middle" fontSize={text.title * 1.1} className="fill-chalk font-mono font-medium">
          {note}
        </text>
      ) : (
        <g textAnchor="middle" fontSize={box.height * 0.5} className="font-extrabold">
          <text x={centre.x} y={centre.y + box.height * 0.18 + text.small * 0.14} fill="#fff" opacity={0.22}>
            ?
          </text>
          <text x={centre.x} y={centre.y + box.height * 0.18} className="fill-[#132a2e]">
            ?
          </text>
        </g>
      )}
    </g>
  )
}

/** A battery, a coil in its way, and a second coil across the terminals. */
export function NetworkInside({ layout, network, source, current, voltage, running, batteryOut, outside }: InsideProps & { network: Network }) {
  const { battery, inner, top, bottom, box, wire, text, charge } = layout
  const { cells, series, shunt } = network
  const supply = batteryOut ? 0 : cells * CELL_VOLTAGE
  const cell = stack(layout, battery.cellInNetwork)
  const edge = box.x + box.width
  const middle = (top + bottom) / 2
  const shuntStart = middle - (shunt * inner.perCm) / 2
  const batteryTop = stackTop(cell, cells)
  const label = { fontSize: text.normal, className: 'fill-chalk font-mono font-medium', 'aria-hidden': true }
  const coil = { radius: inner.radius, perCm: inner.perCm }
  return (
    <g role="group" aria-label={`Inside: ${batteryOut ? 'plain wire in place of the battery' : `a battery of ${formatQuantity(supply)} V`}, a ${series} Ω coil in its way and a ${shunt} Ω coil across the terminals`}>
      <Wire width={wire} voltage={supply} points={corners([battery.x, batteryOut ? bottom : batteryTop], [battery.x, top], [inner.series, top])} />
      <Wire width={wire} voltage={voltage} points={corners([inner.series + series * inner.perCm, top], [edge, top])} />
      <Wire width={wire} voltage={voltage} points={corners([inner.node, top], [inner.node, shuntStart])} />
      <Wire width={wire} points={corners([inner.node, shuntStart + shunt * inner.perCm], [inner.node, bottom])} />
      <Wire width={wire} points={corners([battery.x, battery.bottom], [battery.x, bottom], [edge, bottom])} />
      <CoilGraphic x={inner.series} y={top} {...coil} woundLength={series} liveLength={series} glow={glowAt(source)} />
      <g transform={`translate(${inner.node} ${shuntStart}) rotate(90)`}>
        <CoilGraphic x={0} y={0} {...coil} woundLength={shunt} liveLength={shunt} glow={glowAt(source - current)} />
      </g>
      <ChargeFlow {...charge} path={corners([battery.x, battery.bottom], [battery.x, bottom], [inner.node, bottom])} current={source} running={running} />
      <ChargeFlow {...charge} path={corners([inner.node, bottom], [inner.node, top])} current={source - current} running={running} />
      <ChargeFlow {...charge} path={corners([inner.node, top], [battery.x, top], [battery.x, batteryOut ? bottom : batteryTop])} current={source} running={running} />
      <ChargeFlow {...charge} path={corners([inner.node, bottom], ...outside, [inner.node, top])} current={current} running={running} />
      {!batteryOut && <CellStack layout={cell} cells={cells} />}
      {!batteryOut && (
        <text x={battery.x + battery.width / 2 + text.small * 0.5} y={middle + text.normal * 1.6} {...label}>
          {formatQuantity(supply)} V
        </text>
      )}
      <text x={inner.series + (series * inner.perCm) / 2} y={top + inner.radius + text.normal * 1.15} textAnchor="middle" {...label}>
        {series} Ω
      </text>
      <text x={inner.node - inner.radius - text.small * 0.5} y={middle + text.normal * 0.35} textAnchor="end" {...label}>
        {shunt} Ω
      </text>
    </g>
  )
}

interface BuildProps extends InsideProps {
  build: Build
  onBuild?: (changes: Partial<Build>) => void
  instant: boolean
  name: string
  tungsten?: boolean
}

/** One battery and one coil in a row. Both can be changed while the student is building. */
export function BuildInside({ layout, build, onBuild, instant, name, tungsten = false, source, current, voltage, running, batteryOut, outside }: BuildProps) {
  const { battery, build: inner, top, bottom, box, wire, text, charge } = layout
  const cells = useSmoothed(build.cells, instant)
  const length = useSmoothed(build.coil, instant)
  const cell = stack(layout, battery.cellInBuild)
  const edge = box.x + box.width
  const contact = inner.x + length * inner.perCm
  const lead = inner.x - wire * 2.2
  const supply = batteryOut ? 0 : build.cells * CELL_VOLTAGE
  const batteryTop = batteryOut ? bottom : stackTop(cell, cells)
  const toCoil: [number, number][] = [[battery.x, batteryTop], [battery.x, inner.lead], [lead, inner.lead], [lead, inner.y], [inner.x, inner.y]]
  return (
    <g role="group" aria-label={`Inside: ${batteryOut ? 'plain wire in place of the battery' : `a battery of ${formatQuantity(supply)} V`} and a ${build.coil} Ω ${tungsten ? 'tungsten ' : ''}coil in a row`}>
      <Wire width={wire} voltage={supply} points={corners(...toCoil)} />
      <Wire width={wire} voltage={voltage} points={corners([inner.x + inner.perCm * 0.6, top], [edge, top])} />
      <Wire width={wire} points={corners([battery.x, battery.bottom], [battery.x, bottom], [edge, bottom])} />
      <CoilGraphic x={inner.x} y={inner.y} radius={inner.radius} perCm={inner.perCm} woundLength={HIDDEN_COIL.max} liveLength={length} glow={glowAt(tungsten ? source * 2 : source)} />
      <ChargeFlow
        {...charge}
        path={corners([battery.x, battery.bottom], [battery.x, bottom], ...outside, [contact, top], [contact, inner.y], ...[...toCoil].reverse())}
        current={current}
        running={running}
      />
      {!batteryOut && <CellStack layout={cell} cells={build.cells} onChange={onBuild && ((next) => onBuild({ cells: next }))} />}
      {!batteryOut && (
        <text x={battery.x + battery.width / 2 + text.small * 0.9} y={bottom - wire - text.normal * 0.5} fontSize={text.normal} className="fill-chalk font-mono font-medium" aria-hidden="true">
          {formatQuantity(supply)} V
        </text>
      )}
      <g aria-hidden="true">
        <LengthTag x={contact} y={inner.y + inner.radius + layout.tagGap} size={text.normal} max={edge - 6} label={tungsten ? `${build.coil} Ω cold` : `${build.coil} Ω`} />
      </g>
      <SlidingContact
        layout={{ coil: { x: inner.x, y: inner.y, radius: inner.radius, perCm: inner.perCm }, rod: top, knob: inner.knob }}
        length={build.coil}
        shownLength={length}
        range={HIDDEN_COIL}
        name={`${name} hidden coil`}
        onChange={onBuild && ((next) => onBuild({ coil: next }))}
      />
    </g>
  )
}
