import { type Part, type Solution, solveCircuit } from '../../engine/circuit-solver/solve'
import { CELL_VOLTAGE, TUNGSTEN_PER_WATT } from '../ohms-law/bench'
import { heatedVoltage } from '../ohms-law/model'

/** Usable length of the load coil, in cm. Each centimetre is 1 Ω. */
export const LOAD = { min: 1, max: 20, step: 1 }
/** The coil inside a stand-in box. */
export const HIDDEN_COIL = { min: 1, max: 10, step: 1 }

/** A battery with one coil in its way and another across the terminals. */
export interface Network {
  cells: number
  /** Between the battery and the top terminal, in ohms. */
  series: number
  /** Across the two terminals, in ohms. */
  shunt: number
}

/** One battery and one coil in a row. */
export interface StandIn {
  voltage: number
  resistance: number
}

export interface BoxReading {
  /** Across the terminals, in volts. */
  voltage: number
  /** Through the load, in amperes. */
  current: number
  /** Out of the battery inside, in amperes. */
  source: number
  /** Heat given off inside the box. */
  watts: number
}

/** Box A in the lesson. */
export const BOX_A: Network = { cells: 12, series: 6, shunt: 12 }

/** Every circuit built here has a source, resistors and a path to ground, so it always solves. */
export function solve(parts: Part[]): Solution {
  const result = solveCircuit(parts)
  if (!result.ok) throw new Error(result.error)
  return result
}

const inside = ({ cells, series, shunt }: Network): Part[] => [
  { id: 'battery', kind: 'voltage', from: 'battery top', to: '0', volts: cells * CELL_VOLTAGE },
  { id: 'series', kind: 'resistor', from: 'battery top', to: 'terminal', ohms: series },
  { id: 'shunt', kind: 'resistor', from: 'terminal', to: '0', ohms: shunt },
]
/** `null` is an unplugged load. 0 is plain wire, which the solver knows as a source of 0 V. */
export function loadOf(ohms: number | null): Part[] {
  if (ohms === null) return []
  const between = { id: 'load', from: 'terminal', to: '0' }
  return [ohms === 0 ? { ...between, kind: 'voltage', volts: 0 } : { ...between, kind: 'resistor', ohms }]
}

export function readNetwork(network: Network, load: number | null): BoxReading {
  const { voltages, currents, powers } = solve([...inside(network), ...loadOf(load)])
  return { voltage: voltages['terminal']!, current: currents['load'] ?? 0, source: currents['series']!, watts: powers['series']! + powers['shunt']! }
}

export function readStandIn({ voltage, resistance }: StandIn, load: number | null): BoxReading {
  if (load === null) return { voltage, current: 0, source: 0, watts: 0 }
  const { voltages, currents, powers } = solve([
    { id: 'battery', kind: 'voltage', from: 'battery top', to: '0', volts: voltage },
    { id: 'coil', kind: 'resistor', from: 'battery top', to: 'terminal', ohms: resistance },
    ...loadOf(load),
  ])
  return { voltage: voltages['terminal']!, current: currents['load']!, source: currents['coil']!, watts: powers['coil']! }
}

/**
 * The stand-in for a network: its voltage with nothing connected, and its resistance with the battery
 * swapped for plain wire, found by sending 1 A in at the terminals.
 */
export function theveninOf(network: Network): StandIn {
  const { voltages } = solve([...inside({ ...network, cells: 0 }), { id: 'test', kind: 'current', from: '0', to: 'terminal', amps: 1 }])
  return { voltage: readNetwork(network, null).voltage, resistance: voltages['terminal']! }
}

/** The straight line through two readings of a box, read as a battery and a coil. */
export function fitTwo(a: Pick<BoxReading, 'voltage' | 'current'>, b: Pick<BoxReading, 'voltage' | 'current'>): StandIn {
  const resistance = (a.voltage - b.voltage) / (b.current - a.current)
  return { voltage: a.voltage + a.current * resistance, resistance }
}

/** Box B's design with its coil wound from tungsten: 4 Ω while cold. */
export const HOT_BOX: Network = { cells: 8, series: 4, shunt: Infinity }

/**
 * A network with its series coil wound from tungsten, which resists more as it heats. The linear solver
 * can't do this. The coil's voltage and the terminals' voltage both rise with the battery's current and
 * must add up to the battery's, so there is one answer, and halving the interval finds it.
 */
export function readHotNetwork({ cells, series, shunt }: Network, load: number | null): BoxReading {
  const supply = cells * CELL_VOLTAGE
  const outside = 1 / (1 / shunt + (load === null ? 0 : 1 / load))
  if (outside === Infinity) return { voltage: supply, current: 0, source: 0, watts: 0 }
  let low = 0
  let high = supply / (series + outside) // heating can only reduce the current below this
  for (let step = 0; step < 50; step += 1) {
    const middle = (low + high) / 2
    if (heatedVoltage(middle, series, TUNGSTEN_PER_WATT) + middle * outside < supply) low = middle
    else high = middle
  }
  const source = (low + high) / 2
  const voltage = source * outside
  return { voltage, current: load === null ? 0 : source - voltage / shunt, source, watts: source * (supply - voltage) + voltage ** 2 / shunt }
}
