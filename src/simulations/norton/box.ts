import { type BoxReading, type Network, loadOf, readNetwork, solve, theveninOf } from '../thevenin/box'

/** The load coil, in ohms. At 0 the contact sits at its very start, so plain wire joins the terminals. */
export const LOAD_FROM_WIRE = { min: 0, max: 20, step: 1 }
/** What a steady source can be set to, in amperes. */
export const SOURCE = { min: 0, max: 4, step: 0.5 }

/** A source that pushes the same current whatever is connected, with one coil across the terminals. */
export interface Steady {
  amps: number
  coil: number
}

export function readSteady({ amps, coil }: Steady, load: number | null): BoxReading {
  const { voltages, currents, powers } = solve([
    { id: 'source', kind: 'current', from: '0', to: 'terminal', amps },
    { id: 'coil', kind: 'resistor', from: 'terminal', to: '0', ohms: coil },
    ...loadOf(load),
  ])
  return { voltage: voltages['terminal']!, current: currents['load'] ?? 0, source: amps, watts: powers['coil']! }
}

/** The steady source and coil that stand in for a network: its current through plain wire, and its resistance. */
export const nortonOf = (network: Network): Steady => ({ amps: readNetwork(network, 0).current, coil: theveninOf(network).resistance })

/** A 20-cell solar panel in steady light: 3 A through plain wire, 12 V with nothing connected. */
export const PANEL = { amps: 3, open: 12, knee: 1 }

/**
 * A simplified single-diode panel, with no losses in its wiring. Light drives a steady current, and a
 * growing share of it leaks back inside the cells as the voltage nears its limit. The panel gives less
 * as the voltage rises while the load takes more, so they agree at one voltage. Halving the interval finds it.
 */
export function panelCurrent(voltage: number): number {
  return PANEL.amps * (1 - Math.expm1(voltage / PANEL.knee) / Math.expm1(PANEL.open / PANEL.knee))
}

export function readPanel(load: number | null): BoxReading {
  const at = (voltage: number, current: number) => ({ voltage, current, source: PANEL.amps, watts: voltage * (PANEL.amps - current) })
  if (load === null) return at(PANEL.open, 0)
  if (load === 0) return at(0, PANEL.amps)
  let low = 0
  let high = PANEL.open
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2
    if (panelCurrent(middle) > middle / load) low = middle
    else high = middle
  }
  const voltage = (low + high) / 2
  return at(voltage, voltage / load)
}
