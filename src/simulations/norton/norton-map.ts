import type { MapSubject } from '../../engine/truth-map/subject'
import { BOX_A, readHotNetwork, readNetwork } from '../thevenin/box'

const solved = new Map<string, { voltage: number; current: number }>()

/** Remembered, because every new formula is tested against the same 14,400 circuits. */
function read(load: number, shunt: number, hot: boolean) {
  const key = `${load} ${shunt} ${hot}`
  let reading = solved.get(key)
  if (!reading) {
    reading = (hot ? readHotNetwork : readNetwork)({ ...BOX_A, shunt }, load)
    solved.set(key, reading)
  }
  return reading
}

/** Opens with the claim that a box pushes the same current through any load, which is nearly true for very small ones. */
export const NORTON_MAP: MapSubject = {
  intro:
    'A box holds an 18 V battery. R1 (6 Ω) sits between the battery and the top terminal, and R2 sits across the terminals. Write a formula for the current through a small load. The Truth Map tests it at 14,400 pairs of resistances.',
  target: { symbol: 'I', name: 'load current', unit: 'A' },
  variables: ['IN', 'V', 'R1', 'R2', 'RL'],
  hint: 'Use IN (current through plain wire), V (voltage across the load), R1, R2, RL (load), numbers, + - * / ^ and ( ).',
  example: 'IN',
  x: { min: 0.02, max: 1, count: 160, name: 'Load resistance RL', unit: 'Ω', unitName: 'ohms', ticks: [0.25, 0.5, 0.75, 1], start: 0.5, step: 0.02 },
  y: { min: 1, max: 12, count: 90, name: 'Hidden resistance R2', unit: 'Ω', unitName: 'ohms', ticks: [1, 4, 8, 12], start: 12 },
  tolerance: 0.05,
  values: (RL, R2, hot) => ({ IN: read(0, R2, hot).current, V: read(RL, R2, hot).voltage, R1: BOX_A.series, R2, RL }),
  model: (RL, R2, hot) => read(RL, R2, hot).current,
  alteration: {
    label: 'Make R1 from tungsten',
    note: 'Simplified model: the coil’s resistance rises 5% for each watt it would give off cold. R1 stays its cold resistance, 6 Ω.',
  },
}
