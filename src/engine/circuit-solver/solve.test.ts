import { describe, expect, it } from 'vitest'
import { type Part, solveCircuit } from './solve'

const solved = (parts: Part[]) => {
  const result = solveCircuit(parts)
  if (!result.ok) throw new Error(result.error)
  return result
}
const errorOf = (parts: Part[]) => {
  const result = solveCircuit(parts)
  return result.ok ? null : result.error
}
const battery = (volts: number, plus = 'a', minus = '0'): Part => ({ id: `battery ${plus}${minus}`, kind: 'voltage', from: plus, to: minus, volts })
const resistor = (id: string, from: string, to: string, ohms: number): Part => ({ id, kind: 'resistor', from, to, ohms })

describe('solveCircuit', () => {
  it("gives Ohm's law for one resistor: 10 V across 5 Ω is 2 A", () => {
    const { currents, powers } = solved([battery(10), resistor('R', 'a', '0', 5)])
    expect(currents['R']).toBeCloseTo(2, 12)
    expect(powers['R']).toBeCloseTo(20, 12)
    // A battery that supplies energy takes in negative power.
    expect(powers['battery a0']).toBeCloseTo(-20, 12)
  })

  it('splits 12 V into 2, 4 and 6 V, with both of Kirchhoff’s laws satisfied', () => {
    const { voltages, residual } = solved([battery(12), resistor('R1', 'a', 'b', 1), resistor('R2', 'b', 'c', 2), resistor('R3', 'c', '0', 3)])
    expect(voltages['a']! - voltages['b']!).toBeCloseTo(2, 12)
    expect(voltages['b']! - voltages['c']!).toBeCloseTo(4, 12)
    expect(voltages['c']!).toBeCloseTo(6, 12)
    expect(residual.current).toBeLessThan(1e-12)
    expect(residual.voltage).toBeLessThan(1e-12)
  })

  it('handles current sources: 3 A through 4 Ω in parallel with 12 Ω', () => {
    const { voltages } = solved([{ id: 'I', kind: 'current', from: '0', to: 'a', amps: 3 }, resistor('R1', 'a', '0', 4), resistor('R2', 'a', '0', 12)])
    expect(voltages['a']).toBeCloseTo(9, 12)
  })

  it('needs row swaps when two batteries sit in a chain', () => {
    const { voltages, currents } = solved([battery(9, 'b', 'a'), battery(3, 'a', '0'), resistor('R', 'b', '0', 6)])
    expect(voltages['b']).toBeCloseTo(12, 12)
    expect(currents['R']).toBeCloseTo(2, 12)
  })

  it('uses as much power as it supplies', () => {
    const { powers } = solved([battery(18), resistor('R1', 'a', 'b', 6), resistor('R2', 'b', '0', 12), resistor('load', 'b', '0', 4)])
    expect(Object.values(powers).reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10)
  })

  it.each<[string, Part[], RegExp]>([
    ['no parts', [], /no parts/],
    ['no ground', [resistor('R', 'a', 'b', 5)], /ground/],
    ['zero resistance', [battery(5), resistor('R', 'a', '0', 0)], /R needs a resistance above zero/],
    ['a resistance that is not a number', [battery(5), resistor('R', 'a', '0', NaN)], /R needs a resistance/],
    ['an infinite source', [battery(Infinity), resistor('R', 'a', '0', 1)], /finite/],
    ['a repeated name', [battery(5), resistor('R', 'a', '0', 1), resistor('R', 'a', '0', 2)], /two parts are called R/i],
    ['a separate island', [battery(5), resistor('R', 'a', '0', 1), resistor('S', 'x', 'y', 1)], /not connected/],
    ['batteries that disagree', [battery(5), { id: 'other', kind: 'voltage', from: 'a', to: '0', volts: 6 }], /no single answer/],
    ['a current source with nowhere to go', [{ id: 'I', kind: 'current', from: '0', to: 'a', amps: 1 }], /no single answer/],
  ])('explains a circuit with %s', (_, parts, message) => {
    expect(errorOf(parts)).toMatch(message)
  })
})
