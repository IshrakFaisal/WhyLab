import type { MapSubject } from '../../engine/truth-map/subject'
import { CURRENT, modelVoltage, RESISTANCE } from './model'

/** Resistance runs along x, current along y. */
export const OHMS_LAW_MAP: MapSubject = {
  intro:
    'Write a formula for the voltage across a resistor. The Truth Map tests it at 11,200 combinations of resistance and current.',
  target: { symbol: 'V', name: 'voltage', unit: 'V' },
  variables: ['I', 'R'],
  hint: 'Use I (current), R (resistance), numbers, + - * / ^ and ( ).',
  example: '10*I',
  x: { ...RESISTANCE, count: 160, name: 'Resistance R', unit: 'Ω', unitName: 'ohms', ticks: [1, 5, 10, 15, 20], start: 10 },
  y: { ...CURRENT, count: 70, name: 'Current I', unit: 'A', unitName: 'amperes', ticks: [0.1, 1, 2, 3, 4, 5], start: 1 },
  tolerance: 0.05,
  values: (R, I) => ({ I, R }),
  model: (R, I, heating) => modelVoltage(I, R, heating),
  alteration: {
    label: 'Let the resistor heat up',
    note: 'Simplified model: resistance rises 0.2% for each watt of heat. The slider then sets the cold resistance.',
  },
}
