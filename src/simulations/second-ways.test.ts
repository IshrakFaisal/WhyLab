import { describe, expect, it } from 'vitest'
import { solveCircuit, type Part } from '../engine/circuit-solver/solve'
import { junctionOf, middleOf } from './kcl/trips'
import { heatOf, warmingOf } from './kvl/cups'
import { batteryAlone, supplyAlone, together } from './norton/sheets'
import { flowOf, TUBE_RADIUS, twinOf, WATER } from './ohms-law/water'
import { balanceOf, BOX_WEIGHTS, boxBalance, matches, ohmsOf, singleBalance, weightOf } from './thevenin/beam'
import { BOX_A, readNetwork, readStandIn, theveninOf } from './thevenin/box'

const solve = (parts: Part[]) => {
  const answer = solveCircuit(parts)
  if (!answer.ok) throw new Error(answer.error)
  return answer
}
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)

describe('water through a thin tube', () => {
  it("gets its 1 mL a minute from Poiseuille's law", () => {
    const perSecond = (Math.PI * TUBE_RADIUS ** 4 * WATER.density * WATER.gravity) / (8 * WATER.viscosity)
    expect(perSecond * 1e6 * 60).toBeCloseTo(1, 2)
  })

  it('stays smooth at the fastest setting, well under a Reynolds number of 2,000', () => {
    const speed = (flowOf({ height: 60, tube: 10 }) * 1e-6) / 60 / (Math.PI * TUBE_RADIUS ** 2)
    expect((WATER.density * speed * 2 * TUBE_RADIUS) / WATER.viscosity).toBeLessThan(300)
  })

  it('follows the same pattern as its twin circuit', () => {
    for (const height of range(10, 60, 5)) {
      for (const tube of range(10, 60, 5)) {
        const { volts, ohms } = twinOf({ height, tube })
        const { currents } = solve([
          { id: 'battery', kind: 'voltage', from: 'a', to: '0', volts },
          { id: 'coil', kind: 'resistor', from: 'a', to: '0', ohms },
        ])
        expect(flowOf({ height, tube })).toBeCloseTo(currents['coil']!, 9)
      }
    }
  })
})

describe('round trips that share a wire', () => {
  it('leaves 2 A in the middle when 3 A and 1 A go round', () => expect(middleOf({ left: 3, right: 1 })).toBe(2))

  it('agrees with a real circuit of two batteries and three coils', () => {
    for (const left of range(-3, 3, 0.5)) {
      for (const right of range(-3, 3, 0.5)) {
        // Batteries chosen by walking each loop: 2 Ω outside on each side, 1 Ω in the middle.
        const { currents } = solve([
          { id: 'first', kind: 'voltage', from: 'a', to: '0', volts: 2 * left + middleOf({ left, right }) },
          { id: 'left', kind: 'resistor', from: 'a', to: 'top', ohms: 2 },
          { id: 'middle', kind: 'resistor', from: 'top', to: '0', ohms: 1 },
          { id: 'right', kind: 'resistor', from: 'top', to: 'b', ohms: 2 },
          { id: 'second', kind: 'voltage', from: 'b', to: '0', volts: middleOf({ left, right }) - 2 * right },
        ])
        expect(currents['left']).toBeCloseTo(left, 9)
        expect(currents['right']).toBeCloseTo(right, 9)
        expect(currents['middle']).toBeCloseTo(middleOf({ left, right }), 9)
      }
    }
  })

  it('balances the junction whatever the trips are', () => {
    const total = (list: { amps: number }[]) => list.reduce((sum, { amps }) => sum + amps, 0)
    for (const left of range(-3, 3, 0.5)) {
      for (const right of range(-3, 3, 0.5)) {
        const { into, out } = junctionOf({ left, right })
        expect(total(into)).toBeCloseTo(total(out), 12)
      }
    }
  })
})

describe('three cups of water', () => {
  it('shares 720 J as 240, 120 and 360', () => {
    const { given, cups, charge } = heatOf({ cells: 8, one: 4, two: 2, three: 6 })
    expect([given, ...cups, charge]).toEqual([720, 240, 120, 360, 60])
    expect(warmingOf(360)).toBeCloseTo(1.72, 2)
  })

  it('collects exactly what the battery gives, and gives the meters’ voltages per coulomb', () => {
    for (const cells of range(2, 8)) {
      for (const [one, two, three] of [[3, 3, 3], [8, 3, 5], [3, 7, 4], [8, 8, 8]] as const) {
        const { given, cups, charge } = heatOf({ cells, one, two, three })
        expect(cups[0] + cups[1] + cups[2]).toBeCloseTo(given, 9)
        const { voltages } = solve([
          { id: 'battery', kind: 'voltage', from: 'a', to: '0', volts: cells * 1.5 },
          { id: '1', kind: 'resistor', from: 'a', to: 'b', ohms: one },
          { id: '2', kind: 'resistor', from: 'b', to: 'c', ohms: two },
          { id: '3', kind: 'resistor', from: 'c', to: '0', ohms: three },
        ])
        expect(cups[2] / charge).toBeCloseTo(voltages['c']!, 9)
        expect(given / charge).toBeCloseTo(cells * 1.5, 9)
      }
    }
  })
})

describe('the balance beam', () => {
  it('has box A as 4 at mark 18 and 2 at mark 0', () => {
    expect(BOX_WEIGHTS).toEqual([{ mark: 18, weight: 4 }, { mark: 0, weight: 2 }])
  })

  it('balances at the voltage box A gives, for every load', () => {
    expect(boxBalance(0)).toBeCloseTo(readNetwork(BOX_A, null).voltage, 9)
    for (const ohms of [1, 2, 4, 8, 20]) expect(boxBalance(weightOf(ohms))).toBeCloseTo(readNetwork(BOX_A, ohms).voltage, 9)
  })

  it('can be matched for every load by one weight only, which is the Thevenin stand-in', () => {
    const loads = range(0, 12)
    const found = range(3, 18).flatMap((mark) =>
      range(1, 12).filter((weight) => loads.every((load) => matches({ load, mark, weight }))).map((weight) => ({ mark, weight })),
    )
    expect(found).toEqual([{ mark: 12, weight: 6 }])
    expect(theveninOf(BOX_A).voltage).toBeCloseTo(12, 9)
    expect(theveninOf(BOX_A).resistance).toBeCloseTo(ohmsOf(6), 9)
    expect(singleBalance({ load: 6, mark: 12, weight: 6 })).toBeCloseTo(readStandIn({ voltage: 12, resistance: 4 }, 4).voltage, 9)
    expect(balanceOf(BOX_WEIGHTS)).toBe(12)
  })
})

describe('two sheets added together', () => {
  it('gives 3 A, then 1 A back, so 2 A', () => {
    const sheets = { battery: 18, held: 4 }
    expect([batteryAlone(sheets).out, supplyAlone(sheets).out, together(sheets).out].map((amps) => Number(amps.toFixed(9)))).toEqual([3, -1, 2])
  })

  it('agrees with the whole circuit in every wire', () => {
    for (const battery of [6, 12, 18]) {
      for (const held of range(0, 16)) {
        const { currents } = solve([
          { id: 'battery', kind: 'voltage', from: 'a', to: '0', volts: battery },
          { id: 'series', kind: 'resistor', from: 'a', to: 'terminal', ohms: 6 },
          { id: 'shunt', kind: 'resistor', from: 'terminal', to: '0', ohms: 12 },
          { id: 'out', kind: 'voltage', from: 'terminal', to: '0', volts: held },
        ])
        const sum = together({ battery, held })
        for (const wire of ['series', 'shunt', 'out'] as const) expect(sum[wire]).toBeCloseTo(currents[wire]!, 9)
        expect(sum.out).toBeCloseTo(battery / 6 - held / 4, 9)
      }
    }
  })
})
