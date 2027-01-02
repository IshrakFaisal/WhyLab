import { describe, expect, it } from 'vitest'
import { parseFormula } from '../../engine/expression-parser/parse'
import { mapOf } from '../../engine/truth-map/subject'
import { heatedVoltage, idealVoltage } from './model'
import { OHMS_LAW_MAP } from './ohms-law-map'

function mapFor(source: string, heating = false) {
  const parsed = parseFormula(source, ['I', 'R'])
  if (!parsed.ok) throw new Error(parsed.error)
  return mapOf(OHMS_LAW_MAP, parsed.node, heating)
}

describe('resistor models', () => {
  it('ideal: 2 A through 5 Ω needs 10 V', () => {
    expect(idealVoltage(2, 5)).toBe(10)
  })

  it('heated: V = I*R*(1 + 0.002*I^2*R)', () => {
    expect(heatedVoltage(1, 10)).toBeCloseTo(10.2, 12)
    expect(heatedVoltage(5, 20)).toBeCloseTo(200, 12) // 500 W doubles the resistance
  })
})

describe('acceptance counts on the 160 x 70 grid', () => {
  it.each([
    ['10*I', false, 560, '5.0'],
    ['I*R', false, 11_200, '100.0'],
    ['I+R', false, 388, '3.5'],
    ['I*R', true, 4_058, '36.2'],
  ])('%s, heating %s: holds on %d points (%s%%)', (source, heating, holds, percent) => {
    const map = mapFor(source, heating)
    expect(map.total).toBe(11_200)
    expect(map.holds).toBe(holds)
    expect(((100 * map.holds) / map.total).toFixed(1)).toBe(percent)
  })

  it('10*I holds only in a strip around 10 Ω', () => {
    const map = mapFor('10*I')
    const columns = new Set<number>()
    map.cells.forEach((cell, index) => {
      if (cell === 1) columns.add(index % 160)
    })
    const resistances = [...columns].map((c) => 1 + ((c + 0.5) * 19) / 160)
    expect(Math.min(...resistances)).toBeGreaterThan(9.5)
    expect(Math.max(...resistances)).toBeLessThan(10.6)
  })

  it('marks every point undefined when the formula always divides by zero', () => {
    expect(mapFor('I/(R-R)')).toMatchObject({ holds: 0, undefinedCount: 11_200, problem: 'division-by-zero' })
  })
})
