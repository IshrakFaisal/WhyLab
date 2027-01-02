import type { MapSubject } from '../../engine/truth-map/subject'
import { BOX_A, readHotNetwork, readNetwork } from './box'

const solved = new Map<string, number>()

/** Load voltage. Remembered, because every new formula is tested against the same 14,400 circuits. */
function voltageAt(load: number | null, shunt: number, hot: boolean): number {
  const key = `${load} ${shunt} ${hot}`
  let voltage = solved.get(key)
  if (voltage === undefined) {
    voltage = (hot ? readHotNetwork : readNetwork)({ ...BOX_A, shunt }, load).voltage
    solved.set(key, voltage)
  }
  return voltage
}

/** Opens with the claim that a box holds its voltage whatever is connected, which is nearly true for light loads. */
export const THEVENIN_MAP: MapSubject = {
  intro:
    'A box holds an 18 V battery. R1 (6 Ω) sits between the battery and the top terminal, and R2 sits across the terminals. Write a formula for the voltage across a load. The Truth Map tests it at 14,400 pairs of resistances.',
  target: { symbol: 'V', name: 'load voltage', unit: 'V' },
  variables: ['Vth', 'I', 'R1', 'R2', 'RL'],
  hint: 'Use Vth (voltage with no load), I (load current), R1, R2, RL (load), numbers, + - * / ^ and ( ).',
  example: 'Vth',
  x: { min: 1, max: 60, count: 160, name: 'Load resistance RL', unit: 'Ω', unitName: 'ohms', ticks: [1, 20, 40, 60], start: 4 },
  y: { min: 1, max: 12, count: 90, name: 'Hidden resistance R2', unit: 'Ω', unitName: 'ohms', ticks: [1, 4, 8, 12], start: 12 },
  tolerance: 0.05,
  values: (RL, R2, hot) => ({ Vth: voltageAt(null, R2, hot), I: voltageAt(RL, R2, hot) / RL, R1: BOX_A.series, R2, RL }),
  model: voltageAt,
  alteration: {
    label: 'Make R1 from tungsten',
    note: 'Simplified model: the coil’s resistance rises 5% for each watt it would give off cold. R1 stays its cold resistance, 6 Ω.',
  },
}
