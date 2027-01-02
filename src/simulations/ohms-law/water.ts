/** A tank that is kept topped up, emptying through one thin level tube. Lengths in cm. */
export type Water = {
  /** Water surface above the tube. */
  height: number
  tube: number
}

/**
 * Water in mL per minute. Slow, smooth flow through a narrow tube follows Poiseuille's law: it grows in
 * proportion to the pressure, and so to the height, and shrinks in proportion to the length. A tube about
 * half a millimetre wide passes 1 mL a minute for each cm of height per cm of tube.
 */
export const flowOf = ({ height, tube }: Water) => height / tube

/** The tube's inner radius in metres, and water at 20 °C. Kept so a test can check the figure above. */
export const TUBE_RADIUS = 2.566e-4
export const WATER = { density: 998, viscosity: 1.002e-3, gravity: 9.81 }

/** The circuit with the same numbers: 5 cm of height for a volt, and 5 cm of tube for an ohm. */
export const twinOf = ({ height, tube }: Water) => ({ volts: height / 5, ohms: tube / 5 })
