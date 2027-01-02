/** Two skaters stand still on ice, then push off from each other. */
export type Skaters = {
  /** Masses in kg. */
  a: number
  b: number
  /** Speed of skater A after the push, in m/s. */
  v: number
}

/** Nothing moved before the push, so both must carry equal and opposite momentum after it. */
export const otherSpeed = ({ a, b, v }: Skaters) => (a * v) / b
