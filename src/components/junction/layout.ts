import type { BenchLayout, Point } from '../bench/geometry'

export interface JunctionLayout
  extends Pick<
    BenchLayout,
    'width' | 'height' | 'battery' | 'topWire' | 'rightWire' | 'batteryReturn' | 'meterRadius' | 'switchStart' | 'switchEnd' | 'strip' | 'text' | 'charge' | 'knob'
  > {
  /** Where the wire splits, and where charge arrives from the battery. */
  forkX: number
  coil: { x: number; radius: number; perCm: number }
  first: { y: number; rod: number }
  second: { y: number; rod: number }
  joinSwitch: { start: number; end: number; scale: number }
  mainMeter: Point
  returnMeter: Point
  branchMeterX: number
  tagGap: number
  /** Top left of the pause button, where the corner is taken. */
  action?: Point
  wire: number
}

/** Tablet and desktop. */
export const WIDE_FORK: JunctionLayout = {
  width: 1000,
  height: 800,
  battery: { x: 84, bottom: 468, cellWidth: 84, cellHeight: 38 },
  topWire: 62,
  rightWire: 956,
  batteryReturn: 522,
  forkX: 250,
  coil: { x: 352, radius: 28, perCm: 20.5 },
  first: { y: 246, rod: 158 },
  second: { y: 446, rod: 358 },
  joinSwitch: { start: 266, end: 326, scale: 0.8 },
  mainMeter: { x: 167, y: 522 },
  returnMeter: { x: 352, y: 62 },
  branchMeterX: 870,
  meterRadius: 48,
  switchStart: 640,
  switchEnd: 730,
  strip: { x: 40, y: 612, width: 920, height: 184 },
  text: { small: 16, normal: 18 },
  charge: { radius: 4.5, spacing: 26, speedPerAmp: 24 },
  knob: 44,
  tagGap: 16,
  wire: 8,
}

/** Phones. */
export const TALL_FORK: JunctionLayout = {
  width: 400,
  height: 520,
  battery: { x: 34, bottom: 300, cellWidth: 50, cellHeight: 23 },
  topWire: 42,
  rightWire: 388,
  batteryReturn: 338,
  forkX: 122,
  coil: { x: 181, radius: 16, perCm: 6.15 },
  first: { y: 156, rod: 104 },
  second: { y: 278, rod: 226 },
  joinSwitch: { start: 134, end: 160, scale: 0.42 },
  action: { x: 54, y: 88 },
  mainMeter: { x: 78, y: 338 },
  returnMeter: { x: 130, y: 42 },
  branchMeterX: 350,
  meterRadius: 29,
  switchStart: 236,
  switchEnd: 292,
  strip: { x: 8, y: 392, width: 384, height: 122 },
  text: { small: 13, normal: 14 },
  charge: { radius: 3, spacing: 16, speedPerAmp: 13 },
  knob: 32,
  tagGap: 9,
  wire: 5,
}
