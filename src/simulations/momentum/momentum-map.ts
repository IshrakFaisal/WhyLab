import type { MapSubject } from '../../engine/truth-map/subject'
import { type Crash, GRAVITY, rubbed } from '../../engine/mechanics/collision'
import { RUB_SECONDS, speedsAfter } from './crashes'
import { ignoresSpeed, TOTAL_VARIABLES, valuesOf } from './totals'

/** Cart 1 is always 1 kg at 2 m/s, and cart 2 is parked. */
const crashAt = (e: number, ratio: number): Crash => ({ m1: 1, m2: ratio, v1: 2, v2: 0, e })

/** A track so smooth that light carts barely notice it. */
export const DRAG = 0.01

/** Opens with the common claim that kinetic energy is kept, which holds only near bounciness 1. */
export const MOMENTUM_MAP: MapSubject = {
  title: 'Where does your total survive?',
  intro:
    'Cart 1 is 1 kg at 2 m/s. It hits a parked cart. Write a total, and the Truth Map works it out before and after 8,000 different crashes. It opens with kinetic energy.',
  target: { symbol: 'Total', name: 'the total', unit: '' },
  variables: TOTAL_VARIABLES,
  hint: 'Use m1, v1, m2 and v2, numbers, + - * / ^ and ( ). It holds where the total after is within 5% of the total before.',
  example: '(m1*v1^2 + m2*v2^2)/2',
  x: { min: 0, max: 1, count: 100, step: 0.01, name: 'Bounciness', unit: '', unitName: '', ticks: [0, 0.25, 0.5, 0.75, 1], start: 0 },
  y: { min: 0.25, max: 4.25, count: 80, step: 0.05, name: 'Cart 2 mass as a multiple of cart 1', unit: '', unitName: 'times', ticks: [1, 2, 3, 4], start: 1 },
  tolerance: 0.05,
  values: (e, ratio) => {
    const crash = crashAt(e, ratio)
    return valuesOf(crash, crash)
  },
  after: (e, ratio, rough) => {
    const crash = crashAt(e, ratio)
    return valuesOf(crash, speedsAfter(crash, rough ? DRAG : 0))
  },
  describe: (e, ratio) => `bounciness ${Number(e.toFixed(2))}, cart 2 with ${Number(ratio.toFixed(2))} times the mass`,
  remark: (formula) => (ignoresSpeed(formula) ? 'This total never uses the velocities, so no crash could change it. It holds everywhere and says nothing.' : null),
  alteration: {
    label: 'Let the track rub',
    note: `A slight friction (coefficient ${DRAG}) slows both carts by ${Number((DRAG * GRAVITY * RUB_SECONDS).toFixed(3))} m/s in the ${RUB_SECONDS} s before they are read. The ground takes up what the carts lose.`,
  },
}

/** Kept beside the map so its note can be checked against the model. */
export const dragLoss = () => 1 - rubbed(1, DRAG, RUB_SECONDS)
