import { describe, expect, it } from 'vitest'
import { crashEngine, filmOf, OPENING, RUB_SECONDS, speedsAfter, testCrashes } from '../../simulations/momentum/crashes'
import { collide, energyOf, momentumOf, rubbed, validateCrash } from './collision'

describe('two carts colliding', () => {
  it('stick at 1 m/s, keeping 2 kg·m/s but only half of the energy', () => {
    const after = collide(OPENING)
    expect(after).toEqual({ v1: 1, v2: 1 })
    expect([momentumOf(OPENING, OPENING), momentumOf(OPENING, after)]).toEqual([2, 2])
    expect([energyOf(OPENING, OPENING), energyOf(OPENING, after)]).toEqual([2, 1])
  })

  it('swap speeds with a perfect spring, and keep the energy', () => {
    const spring = { ...OPENING, e: 1 }
    const after = collide(spring)
    expect(after).toEqual({ v1: 0, v2: 2 })
    expect(energyOf(spring, after)).toBe(2)
  })

  it('stop dead when equal masses meet at equal speeds with putty', () => {
    expect(collide({ m1: 1, m2: 1, v1: 3, v2: -3, e: 0 })).toEqual({ v1: 0, v2: 0 })
  })

  it('keep momentum, separate at e times the closing speed, and never gain energy', () => {
    for (const crash of testCrashes()) {
      const after = collide(crash)
      expect(momentumOf(crash, after)).toBeCloseTo(momentumOf(crash, crash), 10)
      expect(after.v2 - after.v1).toBeCloseTo(crash.e * (crash.v1 - crash.v2), 10)
      expect(energyOf(crash, after)).toBeLessThanOrEqual(energyOf(crash, crash) + 1e-9)
      if (crash.e === 1) expect(energyOf(crash, after)).toBeCloseTo(energyOf(crash, crash), 10)
      // Carts cannot pass through each other.
      expect(after.v2).toBeGreaterThanOrEqual(after.v1 - 1e-12)
    }
  })
})

describe('the crash engine', () => {
  it('only makes crashes that can be worked out, and repeats them for the same seed', () => {
    for (const crash of testCrashes()) expect(crashEngine.validate(crash)).toEqual([])
    expect(crashEngine.generate(7)).toEqual(crashEngine.generate(7))
    expect(crashEngine.generate(7)).not.toEqual(crashEngine.generate(8))
  })

  it('explains what is wrong with a crash', () => {
    expect(validateCrash({ ...OPENING, m1: 0 })).toEqual(['Both carts need a mass above 0 kg.'])
    expect(validateCrash({ ...OPENING, e: 1.2 })).toEqual(['Bounciness must be between 0 and 1.'])
    expect(validateCrash({ ...OPENING, v2: 2 })).toEqual(['Cart 1 never catches cart 2, so there is no crash.'])
    expect(validateCrash({ ...OPENING, v1: NaN })).toContain('Every value must be a number.')
  })
})

describe('friction', () => {
  it('slows a cart by friction × 9.81 each second, and never turns it round', () => {
    expect(rubbed(3, 0.2, 0.5)).toBeCloseTo(2.019, 9)
    expect(rubbed(-3, 0.2, 0.5)).toBeCloseTo(-2.019, 9)
    expect(Math.abs(rubbed(0.1, 0.4, 1))).toBe(0)
  })

  it('takes momentum from the carts only when there is some', () => {
    const crash = { ...OPENING, e: 0.5 }
    expect(momentumOf(crash, speedsAfter(crash))).toBeCloseTo(2, 12)
    // Cart 1 leaves at 0.5 m/s and stops. Cart 2 leaves at 1.5 m/s and loses 0.981.
    expect(momentumOf(crash, speedsAfter(crash, 0.2))).toBeCloseTo(0.519, 9)
  })
})

describe('the film of a crash', () => {
  it('meets at the middle, moves at the speeds of the model and stays on the track', () => {
    for (const crash of testCrashes()) {
      for (const friction of [0, 0.3]) {
        const film = filmOf(crash, friction)
        const start = film.at(0)
        const end = film.at(film.end)
        expect(film.at(film.contact)).toMatchObject({ x1: 0, x2: 0 })
        expect(start.v1).toBe(crash.v1)
        expect(Math.min(start.x1, end.x1)).toBeGreaterThan(-3.4)
        expect(Math.max(start.x2, end.x2)).toBeLessThan(3.4)
        expect(end.x2).toBeGreaterThanOrEqual(end.x1 - 1e-12)
        if (!friction) expect(end.x1).toBeCloseTo(collide(crash).v1 * (film.end - film.contact), 10)
        else {
          const after = speedsAfter(crash, friction)
          expect(film.end - film.contact).toBeCloseTo(RUB_SECONDS, 12)
          expect(end.v1).toBeCloseTo(after.v1, 12)
          expect(end.v2).toBeCloseTo(after.v2, 12)
        }
      }
    }
  })

  it('stops a rubbed cart after v² ÷ (2 × friction × 9.81) metres', () => {
    const film = filmOf({ ...OPENING, e: 0.5 }, 0.4)
    expect(film.at(film.end).x1).toBeCloseTo(0.25 / (2 * 0.4 * 9.81), 9)
  })
})
