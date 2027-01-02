/** Two carts on a level track, in SI units. Velocities to the right are positive. */
export interface Crash {
  m1: number
  m2: number
  v1: number
  v2: number
  /** Coefficient of restitution: 0 sticks together, 1 loses no kinetic energy. */
  e: number
}
export interface Velocities {
  v1: number
  v2: number
}

export const GRAVITY = 9.81

/** Readable problems with a crash. Empty if it can be worked out. */
export function validateCrash({ m1, m2, v1, v2, e }: Crash): string[] {
  const problems: string[] = []
  if (![m1, m2, v1, v2, e].every(Number.isFinite)) problems.push('Every value must be a number.')
  if (!(m1 > 0 && m2 > 0)) problems.push('Both carts need a mass above 0 kg.')
  if (!(e >= 0 && e <= 1)) problems.push('Bounciness must be between 0 and 1.')
  if (!(v1 > v2)) problems.push('Cart 1 never catches cart 2, so there is no crash.')
  return problems
}

/**
 * Exact result of a head-on crash. Two conditions fix it: the forces between the carts are equal and
 * opposite, and the carts separate at e times the speed at which they met.
 */
export function collide({ m1, m2, v1, v2, e }: Crash): Velocities {
  const total = m1 + m2
  const shared = (m1 * v1 + m2 * v2) / total
  const bounce = (e * (v1 - v2)) / total
  return { v1: shared - m2 * bounce, v2: shared + m1 * bounce }
}

/** Velocity after sliding for some seconds. Friction slows a cart down and then holds it still. */
export function rubbed(velocity: number, friction: number, seconds: number): number {
  return Math.sign(velocity) * Math.max(0, Math.abs(velocity) - friction * GRAVITY * seconds)
}

type Masses = Pick<Crash, 'm1' | 'm2'>
export const momentumOf = ({ m1, m2 }: Masses, { v1, v2 }: Velocities) => m1 * v1 + m2 * v2
export const energyOf = ({ m1, m2 }: Masses, { v1, v2 }: Velocities) => (m1 * v1 * v1 + m2 * v2 * v2) / 2
