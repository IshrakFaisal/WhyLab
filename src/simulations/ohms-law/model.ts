export const RESISTANCE = { min: 1, max: 20 } // Ω
export const CURRENT = { min: 0.1, max: 5 } // A

/** Fractional rise in resistance per watt of heat. */
export const HEATING_PER_WATT = 0.002

/** Ohmic resistor at constant temperature. */
export function idealVoltage(current: number, resistance: number): number {
  return current * resistance
}

/**
 * Simplified self-heating resistor: V = I*R*(1 + 0.002*I^2*R).
 *
 * R is the cold resistance and I^2*R the heat it would give off while cold, in watts.
 * It ignores time, cooling and the extra heat from the increased resistance.
 */
export function heatedVoltage(current: number, resistance: number): number {
  const watts = current ** 2 * resistance
  return current * resistance * (1 + HEATING_PER_WATT * watts)
}

export function modelVoltage(current: number, resistance: number, heating: boolean): number {
  return heating ? heatedVoltage(current, resistance) : idealVoltage(current, resistance)
}
