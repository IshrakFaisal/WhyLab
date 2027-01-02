import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf, testAt } from '../../engine/truth-map/subject'
import { OPENING } from './crashes'
import { dragLoss, MOMENTUM_MAP } from './momentum-map'
import { otherSpeed } from './skaters'
import { findChange, ignoresSpeed, isPlainMomentum, TOTAL_VARIABLES } from './totals'

const total = (source: string) => {
  const parsed = parseFormula(source, TOTAL_VARIABLES)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.node
}

describe('totals tested against crashes', () => {
  it('breaks "kinetic energy is conserved" with the sticking crash: 2 J becomes 1 J', () => {
    expect(findChange(total('(m1*v1^2 + m2*v2^2)/2'))).toMatchObject({ crash: OPENING, passed: 0, totals: { before: { value: 2 }, after: { value: 1 } } })
  })

  it('breaks v1 + v2 as soon as the masses differ: 3 becomes 4', () => {
    expect(findChange(total('v1 + v2'))).toMatchObject({ crash: { m1: 2, m2: 1, v1: 3, v2: 0, e: 0 }, passed: 2, totals: { before: { value: 3 }, after: { value: 4 } } })
  })

  it('finds no crash that changes momentum, however it is written', () => {
    for (const source of ['m1*v1 + m2*v2', 'v2*m2 + v1*m1', '(m1*v1 + m2*v2)/(m1 + m2)', '-(m1*v1 + m2*v2)^2']) expect(findChange(total(source)), source).toBeNull()
    expect(isPlainMomentum(total('v2*m2 + v1*m1'))).toBe(true)
    expect(isPlainMomentum(total('(m1*v1 + m2*v2)/(m1 + m2)'))).toBe(false)
  })

  it('breaks momentum without its direction', () => {
    // Cart 1 bounces back at 1 m/s while 2 kg leaves at 2 m/s: 3 becomes 1 + 4.
    const change = findChange(total('m1*(v1^2)^0.5 + m2*(v2^2)^0.5'))
    expect(change?.crash).toEqual({ m1: 1, m2: 2, v1: 3, v2: 0, e: 1 })
    expect(change?.totals.before).toMatchObject({ value: 3 })
    expect(change?.totals.after.ok && change.totals.after.value).toBeCloseTo(5, 9)
  })

  it('counts a total with no answer as changed', () => {
    expect(findChange(total('m1*v1/v2'))).toMatchObject({ crash: OPENING, totals: { before: { ok: false }, kept: false } })
  })

  it('spots totals that never use the velocities', () => {
    for (const source of ['m1 + m2', '7', 'm1*v1 - v1*m1']) expect(ignoresSpeed(total(source)), source).toBe(true)
    for (const source of ['v1', 'm1*v1 + m2*v2', 'm1/v2']) expect(ignoresSpeed(total(source)), source).toBe(false)
  })
})

describe('the Truth Map for totals', () => {
  const energy = total(MOMENTUM_MAP.example)
  const momentum = total('m1*v1 + m2*v2')

  it('shows kinetic energy kept only near bounciness 1', () => {
    const map = mapOf(MOMENTUM_MAP, energy)
    expect(map.total).toBe(8000)
    expect(map.holds).toBeGreaterThan(0)
    expect(map.holds / map.total).toBeLessThan(0.06)
    for (let row = 0; row < MOMENTUM_MAP.y.count; row += 1) {
      const cells = [...map.cells.slice(row * MOMENTUM_MAP.x.count, (row + 1) * MOMENTUM_MAP.x.count)]
      expect(cells.at(-1)).toBe(1)
      // The share lost is (1 − e²) × ratio ÷ (1 + ratio), so nothing below e = 0.85 can hold.
      expect(cells.slice(0, 85)).not.toContain(1)
    }
    expect(testAt(MOMENTUM_MAP, energy, 0, 1, false)).toEqual({ claim: { ok: true, value: 1 }, actual: 2 })
  })

  it('shows momentum holding everywhere, then losing heavy carts to friction', () => {
    expect(mapOf(MOMENTUM_MAP, momentum).holds).toBe(8000)
    const rough = mapOf(MOMENTUM_MAP, momentum, true)
    expect(rough.holds).toBeGreaterThan(0)
    expect(rough.holds).toBeLessThan(4000)
    expect(MOMENTUM_MAP.alteration!.note).toContain(`by ${dragLoss().toFixed(3)} m/s`)
  })

  it('marks totals that divide by a parked cart’s speed as having no answer', () => {
    expect(mapOf(MOMENTUM_MAP, total('m1/v2'))).toMatchObject({ undefinedCount: 8000, problem: 'division-by-zero' })
  })

  it('says so when a total is true but empty', () => {
    expect(MOMENTUM_MAP.remark!(total('m1 + m2'))).toMatch(/says nothing/)
    expect(MOMENTUM_MAP.remark!(momentum)).toBeNull()
  })
})

it('sends a skater of half the mass off at twice the speed', () => {
  expect(otherSpeed({ a: 80, b: 40, v: 1 })).toBe(2)
})
