import { collide, type Crash, GRAVITY, rubbed, validateCrash, type Velocities } from '../../engine/mechanics/collision'
import { seededRandom } from '../../utils/random'

/** One cart rolls into an identical parked one, and they stick. */
export const OPENING: Crash = { m1: 1, m2: 1, v1: 2, v2: 0, e: 0 }

/** What students can set. Cart 2 is parked or coming the other way, so there is always a crash. */
export const DIALS = [
  { key: 'm1', label: 'Mass 1', unit: 'kg', unitName: 'kilograms', min: 1, max: 4, step: 0.5 },
  { key: 'm2', label: 'Mass 2', unit: 'kg', unitName: 'kilograms', min: 1, max: 4, step: 0.5 },
  { key: 'v1', label: 'Velocity 1', unit: 'm/s', unitName: 'metres per second', min: 0.5, max: 3, step: 0.5 },
  { key: 'v2', label: 'Velocity 2', unit: 'm/s', unitName: 'metres per second', min: -3, max: 0, step: 0.5 },
  { key: 'e', label: 'Bounciness', unit: '', unitName: '', min: 0, max: 1, step: 0.1 },
] as const
export type Dial = (typeof DIALS)[number]['key']

/** With friction, speeds are read this long after the crash. */
export const RUB_SECONDS = 0.5

/** Velocities once the crash is over. With friction, a moment later. */
export function speedsAfter(crash: Crash, friction = 0): Velocities {
  const { v1, v2 } = collide(crash)
  return friction ? { v1: rubbed(v1, friction, RUB_SECONDS), v2: rubbed(v2, friction, RUB_SECONDS) } : { v1, v2 }
}

/** Crashes known to trip up wrong formulas, simplest first. */
const boundaryCrashes = (): Crash[] => [
  OPENING,
  { ...OPENING, e: 1 },
  { m1: 2, m2: 1, v1: 3, v2: 0, e: 0 },
  { m1: 1, m2: 2, v1: 3, v2: 0, e: 1 },
  { m1: 1, m2: 1, v1: 2, v2: -2, e: 0 },
  { m1: 3, m2: 1, v1: 1, v2: -3, e: 0.5 },
]

function generateCrash(seed: number): Crash {
  const random = seededRandom(seed)
  const pick = ({ min, max, step }: (typeof DIALS)[number]) => Number((min + step * Math.floor(random() * (Math.round((max - min) / step) + 1))).toFixed(1))
  const [m1, m2, v1, v2, e] = DIALS.map(pick) as [number, number, number, number, number]
  return { m1, m2, v1, v2, e }
}

export const crashEngine = { validate: validateCrash, run: speedsAfter, generate: generateCrash, boundaryCases: boundaryCrashes }

/** Every formula is tried on these: the boundary cases, then 200 seeded ones. */
export const testCrashes = (): Crash[] => [...boundaryCrashes(), ...Array.from({ length: 200 }, (_, seed) => generateCrash(seed + 1))]

/** Where both carts are at any moment. Positions are of the faces that meet, in metres from the meeting point. */
export interface Film {
  contact: number
  end: number
  at: (seconds: number) => Velocities & { x1: number; x2: number }
}

/** Longest distances, in metres, that keep both carts on the track as drawn. */
const APPROACH = 2.9
const RETREAT = 3.1

export function filmOf(crash: Crash, friction = 0): Film {
  const contact = Math.min(1.2, APPROACH / Math.max(crash.v1, -crash.v2))
  const after = collide(crash)
  const fastest = Math.max(Math.abs(after.v1), Math.abs(after.v2))
  const end = contact + (friction ? RUB_SECONDS : Math.min(1.6, RETREAT / Math.max(fastest, 0.1)))
  const travelled = (velocity: number, seconds: number) => {
    const slowing = friction * GRAVITY
    const moving = slowing ? Math.min(seconds, Math.abs(velocity) / slowing) : seconds
    return velocity * moving - (Math.sign(velocity) * slowing * moving * moving) / 2
  }
  return {
    contact,
    end,
    at: (seconds) => {
      const since = seconds - contact
      if (since < 0) return { x1: crash.v1 * since, x2: crash.v2 * since, v1: crash.v1, v2: crash.v2 }
      return {
        x1: travelled(after.v1, since),
        x2: travelled(after.v2, since),
        v1: rubbed(after.v1, friction, since),
        v2: rubbed(after.v2, friction, since),
      }
    },
  }
}
