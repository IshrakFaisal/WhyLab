export interface Point {
  x: number
  y: number
}

export interface BenchLayout {
  width: number
  height: number
  battery: { x: number; bottom: number; cellWidth: number; cellHeight: number }
  topWire: number
  rightWire: number
  leftWire: number
  batteryReturn: number
  ammeter: Point
  voltmeter: Point
  meterRadius: number
  switchStart: number
  switchEnd: number
  rod: number
  coil: { x: number; y: number; radius: number; perCm: number }
  /** Tallest the voltage slope above the coil can get. */
  slopeHeight: number
  strip: { x: number; y: number; width: number; height: number }
  text: { small: number; normal: number }
  charge: { radius: number; spacing: number; speedPerAmp: number }
  knob: number
}

/** Tablet and desktop. */
export const WIDE: BenchLayout = {
  width: 1000,
  height: 800,
  battery: { x: 108, bottom: 470, cellWidth: 84, cellHeight: 41 },
  topWire: 76,
  rightWire: 920,
  leftWire: 214,
  batteryReturn: 502,
  ammeter: { x: 370, y: 76 },
  voltmeter: { x: 560, y: 166 },
  meterRadius: 58,
  switchStart: 680,
  switchEnd: 780,
  rod: 300,
  coil: { x: 270, y: 414, radius: 30, perCm: 29.5 },
  slopeHeight: 62,
  strip: { x: 40, y: 540, width: 920, height: 246 },
  text: { small: 16, normal: 19 },
  charge: { radius: 4.5, spacing: 26, speedPerAmp: 36 },
  knob: 48,
}

/** Phones. */
export const TALL: BenchLayout = {
  width: 400,
  height: 486,
  battery: { x: 44, bottom: 304, cellWidth: 54, cellHeight: 24 },
  topWire: 50,
  rightWire: 384,
  leftWire: 88,
  batteryReturn: 326,
  ammeter: { x: 146, y: 48 },
  voltmeter: { x: 228, y: 122 },
  meterRadius: 39,
  switchStart: 250,
  switchEnd: 316,
  rod: 202,
  coil: { x: 112, y: 280, radius: 19, perCm: 12.4 },
  slopeHeight: 36,
  strip: { x: 8, y: 362, width: 384, height: 118 },
  text: { small: 13, normal: 15 },
  charge: { radius: 3.2, spacing: 17, speedPerAmp: 20 },
  knob: 34,
}

export const contactX = ({ coil }: { coil: Pick<BenchLayout['coil'], 'x' | 'perCm'> }, length: number) => coil.x + length * coil.perCm

/** Top of the cells in use, where the positive lead clips on. */
export const stackTop = ({ battery }: Pick<BenchLayout, 'battery'>, cells: number) => battery.bottom - cells * battery.cellHeight

/** The way electrons travel: out of the battery's negative end, along the coil, and round to the positive end. */
export function electronPath(layout: BenchLayout, length: number, cells: number): Point[] {
  const { battery, batteryReturn, leftWire, coil, rod, rightWire, topWire } = layout
  const contact = contactX(layout, length)
  return [
    { x: battery.x, y: battery.bottom },
    { x: battery.x, y: batteryReturn },
    { x: leftWire, y: batteryReturn },
    { x: leftWire, y: coil.y },
    { x: contact, y: coil.y },
    { x: contact, y: rod },
    { x: rightWire, y: rod },
    { x: rightWire, y: topWire },
    { x: battery.x, y: topWire },
    { x: battery.x, y: stackTop(layout, cells) },
  ]
}

export const toPath = (points: readonly Point[]) => points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')

/** Converts a pointer position on screen to the drawing's own units. */
export function toDrawing(svg: SVGGraphicsElement | null, event: { clientX: number; clientY: number }): Point {
  const matrix = svg?.getScreenCTM()
  if (!matrix) return { x: 0, y: 0 }
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  return { x, y }
}

/** How brightly the coil glows, from 0 to 1. Illustrative: it starts at 1 A and is full at 4 A. */
export const glowAt = (current: number) => Math.min(1, Math.max(0, (current - 1) / 3)) ** 0.75

/**
 * The pointer's place in the units a control is drawn in. Measured from the group around the control,
 * because on a bench with several boxes each box is shifted inside the drawing.
 */
export const pointerAt = (event: { clientX: number; clientY: number; currentTarget: SVGGElement }) =>
  toDrawing(event.currentTarget.parentNode as SVGGraphicsElement | null, event)
