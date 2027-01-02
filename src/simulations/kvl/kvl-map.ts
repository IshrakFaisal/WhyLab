import type { MapSubject } from '../../engine/truth-map/subject'
import { MAX_CELLS } from '../ohms-law/bench'
import { LOOP_COIL, readLoop } from './loop'

const THIRD = 3
const loopAt = (R1: number, R2: number) => readLoop({ cells: MAX_CELLS, coils: [R1, R2, THIRD], closed: true })

const coil = { min: LOOP_COIL.min, max: LOOP_COIL.max, unit: 'Ω', unitName: 'ohms', ticks: [1, 4, 7, 10], start: 3 }

/** Opens with the common claim that coils in a chain share the voltage equally. */
export const KVL_MAP: MapSubject = {
  intro:
    'Three coils in a chain share a 12 V battery. The third is fixed at 3 Ω. Write a formula for the voltage across coil 1. The Truth Map tests it at 14,400 pairs of resistances.',
  target: { symbol: 'V1', name: 'coil 1 voltage', unit: 'V' },
  variables: ['V', 'V2', 'V3', 'I', 'R1', 'R2'],
  hint: 'Use V (battery voltage), V2, V3, I, R1, R2, numbers, + - * / ^ and ( ).',
  example: 'V/3',
  x: { ...coil, count: 160, name: 'Coil 1 resistance R1' },
  y: { ...coil, count: 90, name: 'Coil 2 resistance R2' },
  tolerance: 0.05,
  values: (R1, R2) => {
    const { supply, current, drops } = loopAt(R1, R2)
    return { V: supply, V2: drops[1], V3: drops[2], I: current, R1, R2 }
  },
  model: (R1, R2) => loopAt(R1, R2).drops[0],
}
