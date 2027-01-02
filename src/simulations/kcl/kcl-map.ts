import type { MapSubject } from '../../engine/truth-map/subject'
import { COIL_LENGTH, MAX_CELLS } from '../ohms-law/bench'
import { readJunction } from './junction'

const forkAt = (R1: number, R2: number) => readJunction({ cells: MAX_CELLS, first: R1, second: R2, closed: true, joined: true })

const branch = { min: COIL_LENGTH.min, max: COIL_LENGTH.max, unit: 'Ω', unitName: 'ohms', ticks: [3, 5, 10, 15, 20], start: 10 }

/** Opens with the common claim that current splits equally, which holds only where the branches match. */
export const KCL_MAP: MapSubject = {
  intro:
    'Two branches share a 12 V battery. Write a formula for the current in branch 1. The Truth Map tests it at 14,400 pairs of resistances.',
  target: { symbol: 'I1', name: 'branch 1 current', unit: 'A' },
  variables: ['I', 'I2', 'R1', 'R2'],
  hint: 'Use I (main current), I2 (branch 2 current), R1, R2, numbers, + - * / ^ and ( ).',
  example: 'I/2',
  x: { ...branch, count: 160, name: 'Branch 1 resistance R1' },
  y: { ...branch, count: 90, name: 'Branch 2 resistance R2' },
  tolerance: 0.05,
  values: (R1, R2) => {
    const { main, second } = forkAt(R1, R2)
    return { I: main, I2: second, R1, R2 }
  },
  model: (R1, R2) => forkAt(R1, R2).first,
}
