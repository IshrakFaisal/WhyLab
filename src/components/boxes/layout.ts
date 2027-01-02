import type { Point } from '../bench/geometry'

export const corners = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))

/** One box with its meters, switch and load. Modules are stacked, each `gap` below the last. */
export interface ModuleLayout {
  width: number
  height: number
  gap: number
  box: { x: number; y: number; width: number; height: number }
  /** Heights of the wires from the top and bottom terminals. */
  top: number
  bottom: number
  battery: { x: number; bottom: number; width: number; cellInNetwork: number; cellInBuild: number }
  /** A steady source, which stands where a battery would. */
  source: { y: number; radius: number }
  /** Coils inside a box with three parts. */
  inner: { series: number; node: number; radius: number; perCm: number }
  /** The coil and contact inside a box with two parts. */
  build: { x: number; y: number; radius: number; perCm: number; lead: number; knob: number }
  voltmeter: { x: number; y: number; radius: number }
  ammeter: { x: number; radius: number }
  switch: { start: number; end: number; scale: number }
  load: { x: number; radius: number; perCm: number; rod: number; knob: number }
  rightWire: number
  tagGap: number
  text: { small: number; normal: number; title: number }
  wire: number
  charge: { radius: number; spacing: number; speedPerAmp: number }
  /** The magnified view of the load, under a box that has the bench to itself. */
  strip: { x: number; y: number; width: number; height: number }
  /** Top left of the pause button. */
  action: { x: number; y: number }
}

/** Tablet and desktop. */
export const WIDE_MODULE: ModuleLayout = {
  width: 1000,
  height: 326,
  gap: 10,
  box: { x: 12, y: 30, width: 400, height: 262 },
  top: 82,
  bottom: 262,
  battery: { x: 72, bottom: 250, width: 72, cellInNetwork: 13, cellInBuild: 18 },
  source: { y: 172, radius: 36 },
  inner: { series: 140, node: 346, radius: 17, perCm: 11 },
  build: { x: 158, y: 164, radius: 20, perCm: 17, lead: 100, knob: 40 },
  voltmeter: { x: 480, y: 164, radius: 46 },
  ammeter: { x: 590, radius: 42 },
  switch: { start: 730, end: 800, scale: 0.9 },
  load: { x: 586, radius: 22, perCm: 18, rod: 188, knob: 44 },
  rightWire: 976,
  tagGap: 11,
  text: { small: 16, normal: 18, title: 20 },
  wire: 8,
  charge: { radius: 4.5, spacing: 26, speedPerAmp: 32 },
  strip: { x: 12, y: 356, width: 964, height: 250 },
  action: { x: 946, y: 2 },
}

/** Phones. */
export const TALL_MODULE: ModuleLayout = {
  width: 400,
  height: 204,
  gap: 4,
  box: { x: 4, y: 22, width: 170, height: 156 },
  top: 52,
  bottom: 160,
  battery: { x: 34, bottom: 153, width: 42, cellInNetwork: 7.6, cellInBuild: 10 },
  source: { y: 106, radius: 22 },
  inner: { series: 66, node: 150, radius: 9, perCm: 5.2 },
  build: { x: 76, y: 98, radius: 11, perCm: 7.8, lead: 64, knob: 26 },
  voltmeter: { x: 206, y: 106, radius: 28 },
  ammeter: { x: 260, radius: 26 },
  switch: { start: 300, end: 330, scale: 0.5 },
  load: { x: 250, radius: 13, perCm: 6.5, rod: 112, knob: 28 },
  rightWire: 392,
  tagGap: 6,
  text: { small: 12.5, normal: 14, title: 15 },
  wire: 5,
  charge: { radius: 3, spacing: 16, speedPerAmp: 17 },
  strip: { x: 4, y: 210, width: 392, height: 112 },
  action: { x: 354, y: -6 },
}
