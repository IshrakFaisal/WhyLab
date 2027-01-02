import { BOX_A } from '../thevenin/box'

/** Box A with its terminals held at a chosen voltage by a supply outside. Both in volts. */
export type Sheets = { battery: number; held: number }

export interface Currents {
  /** From the battery through its coil. */
  series: number
  /** Down through the coil across the terminals. */
  shunt: number
  /** Out of the top terminal. Negative when the supply pushes current in. */
  out: number
}

const { series: near, shunt: across } = BOX_A

/** The battery works alone: the supply outside is turned down to 0 V, like plain wire. */
export const batteryAlone = ({ battery }: Sheets): Currents => ({ series: battery / near, shunt: 0, out: battery / near })

/** The supply works alone: the battery is swapped for plain wire. */
export const supplyAlone = ({ held }: Sheets): Currents => ({ series: -held / near, shunt: held / across, out: -held / near - held / across })

/** Both together, added wire by wire. */
export function together(sheets: Sheets): Currents {
  const [a, b] = [batteryAlone(sheets), supplyAlone(sheets)]
  return { series: a.series + b.series, shunt: a.shunt + b.shunt, out: a.out + b.out }
}
