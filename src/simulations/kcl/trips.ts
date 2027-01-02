/** Two round trips that share the middle wire. Clockwise is positive, in amperes. */
export type Trips = { left: number; right: number }

/** Down the middle wire. Two clockwise trips pass through it in opposite directions. */
export const middleOf = ({ left, right }: Trips) => left - right

/** Currents at the top junction, sorted by whether they arrive or leave. Each list names its wire. */
export function junctionOf(trips: Trips) {
  const arriving = [
    { wire: 'left', amps: trips.left },
    { wire: 'middle', amps: -middleOf(trips) },
    { wire: 'right', amps: -trips.right },
  ]
  return {
    into: arriving.filter(({ amps }) => amps > 0),
    out: arriving.filter(({ amps }) => amps < 0).map(({ wire, amps }) => ({ wire, amps: -amps })),
  }
}
