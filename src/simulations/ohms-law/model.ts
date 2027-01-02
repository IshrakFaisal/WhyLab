export const RESISTANCE = { min: 1, max: 20 } // Ω
export const CURRENT = { min: 0.1, max: 5 } // A

/** Fractional rise in resistance per watt of heat. */
export const HEATING_PER_WATT = 0.002

/** Ohmic resistor at constant temperature. */
export function idealVoltage(current: number, resistance: number): number {
  return current * resistance
}

/**
 * Simplified self-heating resistor: V = I*R*(1 + k*I^2*R), with k = 0.002 per watt by default.
 *
 * R is the cold resistance and I^2*R the heat it would give off while cold, in watts.
 * It ignores time, cooling and the extra heat from the increased resistance.
 */
export function heatedVoltage(current: number, resistance: number, perWatt = HEATING_PER_WATT): number {
  const watts = current ** 2 * resistance
  return current * resistance * (1 + perWatt * watts)
}

/**
 * Current that gives `voltage` in the self-heating model. heatedVoltage only ever rises with
 * current, so there is one answer, and halving the interval 60 times finds it.
 */
export function heatedCurrent(voltage: number, resistance: number, perWatt = HEATING_PER_WATT): number {
  let low = 0
  let high = voltage / resistance // heating can only reduce the current below this
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2
    if (heatedVoltage(middle, resistance, perWatt) < voltage) low = middle
    else high = middle
  }
  return (low + high) / 2
}

export function modelVoltage(current: number, resistance: number, heating: boolean): number {
  return heating ? heatedVoltage(current, resistance) : idealVoltage(current, resistance)
}
