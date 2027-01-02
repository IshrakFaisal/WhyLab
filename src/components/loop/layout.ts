import type { BenchLayout, Point } from '../bench/geometry'

export interface LoopLayout
  extends Pick<BenchLayout, 'width' | 'height' | 'battery' | 'topWire' | 'rightWire' | 'batteryReturn' | 'meterRadius' | 'switchStart' | 'switchEnd' | 'strip' | 'text' | 'charge' | 'knob' | 'rod'> {
  /** Height of the coils' own wire. */
  row: number
  coil: { starts: readonly [number, number, number]; radius: number; perCm: number }
  /** From a coil's start to where the next part begins. */
  coilSpan: number
  meterY: number
  batteryMeter: Point & { lead: number }
  ammeter: Point
  switchScale: number
  tagGap: number
  wire: number
  /** Top left of the pause button. */
  action: Point
}

/** Tablet and desktop. Each part of the landscape sits directly under its part of the circuit. */
export const WIDE_LOOP: LoopLayout = {
  width: 1000,
  height: 800,
  battery: { x: 80, bottom: 444, cellWidth: 84, cellHeight: 30 },
  topWire: 172,
  rightWire: 964,
  batteryReturn: 484,
  rod: 78,
  row: 172,
  coil: { starts: [226, 431, 636], radius: 28, perCm: 16.5 },
  coilSpan: 187,
  meterY: 304,
  batteryMeter: { x: 176, y: 304, lead: 176 },
  ammeter: { x: 540, y: 484 },
  meterRadius: 44,
  switchStart: 850,
  switchEnd: 920,
  switchScale: 0.9,
  strip: { x: 24, y: 556, width: 952, height: 238 },
  text: { small: 16, normal: 18 },
  charge: { radius: 4.5, spacing: 26, speedPerAmp: 30 },
  knob: 44,
  tagGap: 14,
  wire: 8,
  action: { x: 940, y: 8 },
}

/** Phones. */
export const TALL_LOOP: LoopLayout = {
  width: 400,
  height: 502,
  battery: { x: 32, bottom: 268, cellWidth: 46, cellHeight: 19 },
  topWire: 92,
  rightWire: 388,
  batteryReturn: 304,
  rod: 40,
  row: 92,
  coil: { starts: [94, 174, 254], radius: 14, perCm: 5.6 },
  coilSpan: 70,
  meterY: 168,
  batteryMeter: { x: 98, y: 246, lead: 70 },
  ammeter: { x: 246, y: 304 },
  meterRadius: 27,
  switchStart: 340,
  switchEnd: 372,
  switchScale: 0.5,
  strip: { x: 4, y: 352, width: 392, height: 144 },
  text: { small: 13, normal: 14 },
  charge: { radius: 3, spacing: 16, speedPerAmp: 16 },
  knob: 30,
  tagGap: 7,
  wire: 5,
  action: { x: 350, y: 0 },
}
