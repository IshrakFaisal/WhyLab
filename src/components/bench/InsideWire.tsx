import { useEffect, useRef } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { seededRandom } from '../../utils/random'

export type Focus = 'push' | 'drift' | 'count' | null

interface Props {
  current: number
  voltsPerCm: number
  focus: Focus
  running: boolean
  /** Plain wire, whose resistance is too small to warm it. */
  plain?: boolean
}

interface Electron {
  x: number
  y: number
  angle: number
  /** Seconds before it can bounce again, so it doesn't get stuck on an atom. */
  free: number
  trail: { x: number; y: number }[]
}

interface Atom {
  x: number
  y: number
  flash: number
  phase: number
}

interface World {
  width: number
  height: number
  atoms: Atom[]
  electrons: Electron[]
  random: () => number
  time: number
}

const THERMAL_SPEED = 62 // px per second. Real thermal motion is vastly faster than drift.
const DRIFT_PER_AMP = 27 // px per second
const TRAIL = 70

/**
 * An illustration of charge inside the metal, not a simulation used for any reading.
 * Atoms stay in place and vibrate. Electrons bounce at random, with a drift added that is
 * proportional to the current from the circuit model.
 */
export function InsideWire({ current, voltsPerCm, focus, running, plain = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World | null>(null)

  function render(seconds: number) {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const { clientWidth: width, clientHeight: height } = element
    if (width === 0) return
    const density = Math.min(2, window.devicePixelRatio || 1)
    if (element.width !== Math.round(width * density) || element.height !== Math.round(height * density)) {
      element.width = Math.round(width * density)
      element.height = Math.round(height * density)
    }
    if (world.current?.width !== width || world.current.height !== height) world.current = createWorld(width, height)
    if (seconds > 0) advance(world.current, current * DRIFT_PER_AMP * (width > 500 ? 1 : 0.6), seconds)
    context.setTransform(density, 0, 0, density, 0, 0)
    draw(context, world.current, { current, voltsPerCm, focus, plain })
  }

  useEffect(() => render(0))
  useAnimationLoop(render, running)

  const pace = current === 0 ? 'bounce about but do not drift' : current < 1 ? 'drift slowly' : current < 2.5 ? 'drift steadily' : 'drift quickly'
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`Inside the coil: electrons ${pace}${current === 0 ? '' : ' towards the positive end'}, bouncing off vibrating atoms.`}
      className="size-full"
    />
  )
}

function createWorld(width: number, height: number): World {
  const random = seededRandom(11)
  const columns = Math.round(width / 58)
  const atoms: Atom[] = []
  const rows = height > 150 ? 4 : 3
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      atoms.push({
        x: ((column + (row % 2 ? 0.75 : 0.25)) * width) / columns,
        y: height * (0.27 + (row * 0.62) / (rows - 1)),
        flash: 0,
        phase: random() * 7,
      })
    }
  }
  const electrons = Array.from({ length: Math.round((width * height) / 2400) }, () => ({
    x: random() * width,
    y: height * (0.2 + random() * 0.7),
    angle: random() * Math.PI * 2,
    free: random() * 0.3,
    trail: [],
  }))
  return { width, height, atoms, electrons, random, time: 0 }
}

function advance(world: World, drift: number, seconds: number) {
  const { width, height, atoms, electrons, random } = world
  world.time += seconds
  for (const atom of atoms) atom.flash = Math.max(0, atom.flash - seconds * 4)
  for (const electron of electrons) {
    electron.free -= seconds
    electron.x += (Math.cos(electron.angle) * THERMAL_SPEED + drift) * seconds
    electron.y += Math.sin(electron.angle) * THERMAL_SPEED * seconds
    if (electron.y < height * 0.16 || electron.y > height * 0.94) {
      electron.angle = -electron.angle
      electron.y = Math.min(height * 0.94, Math.max(height * 0.16, electron.y))
    }
    if (electron.x > width || electron.x < 0) {
      electron.x = (electron.x + width) % width
      electron.trail = []
    }
    if (electron.free <= 0) {
      const hit = atoms.find((atom) => Math.hypot(atom.x - electron.x, atom.y - electron.y) < 13)
      if (hit) {
        hit.flash = 1
        electron.angle = random() * Math.PI * 2
        electron.free = 0.25
      }
    }
    electron.trail.push({ x: electron.x, y: electron.y })
    if (electron.trail.length > TRAIL) electron.trail.shift()
  }
}

function draw(
  context: CanvasRenderingContext2D,
  { width, height, atoms, electrons, time }: World,
  { current, voltsPerCm, focus, plain }: Omit<Props, 'running'>,
) {
  context.clearRect(0, 0, width, height)
  const warmth = plain ? 0 : Math.min(1, current / 4)
  if (warmth > 0) {
    const heat = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.6)
    heat.addColorStop(0, `rgb(240 90 30 / ${warmth * 0.42})`)
    heat.addColorStop(1, 'rgb(240 90 30 / 0)')
    context.fillStyle = heat
    context.fillRect(0, 0, width, height)
  }

  for (const atom of atoms) {
    const shake = 0.6 + warmth * 2.2
    const x = atom.x + Math.sin(time * 19 + atom.phase) * shake
    const y = atom.y + Math.cos(time * 23 + atom.phase * 2) * shake
    context.beginPath()
    context.arc(x, y, 9, 0, Math.PI * 2)
    context.fillStyle = `rgb(${78 + 150 * warmth} 112 ${118 - 50 * warmth})`
    context.fill()
    if (atom.flash > 0) {
      context.lineWidth = 2
      context.strokeStyle = `rgb(255 214 170 / ${atom.flash * 0.8})`
      context.stroke()
    }
    context.strokeStyle = '#e8ecee'
    context.lineWidth = 1.5
    context.beginPath()
    context.moveTo(x - 3.5, y)
    context.lineTo(x + 3.5, y)
    context.moveTo(x, y - 3.5)
    context.lineTo(x, y + 3.5)
    context.stroke()
  }

  // A few electrons leave a trail, so the slow drift can be seen through the random bouncing.
  const followed = focus === 'drift' ? 5 : 2
  electrons.forEach((electron, index) => {
    if (index < followed && electron.trail.length > 1) {
      context.beginPath()
      electron.trail.forEach((point, i) => (i ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)))
      context.strokeStyle = 'rgb(111 198 255 / 0.55)'
      context.lineWidth = 1.5
      context.stroke()
    }
    context.beginPath()
    context.arc(electron.x, electron.y, index < followed ? 9 : 7, 0, Math.PI * 2)
    context.fillStyle = 'rgb(111 198 255 / 0.2)'
    context.fill()
    context.beginPath()
    context.arc(electron.x, electron.y, index < followed ? 5 : 3.6, 0, Math.PI * 2)
    context.fillStyle = index < followed ? '#d5efff' : '#6fc6ff'
    context.fill()
  })

  if (focus === 'count') {
    context.setLineDash([6, 6])
    context.strokeStyle = '#e8ecee'
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(width / 2, height * 0.16)
    context.lineTo(width / 2, height)
    context.stroke()
    context.setLineDash([])
  }

  if (voltsPerCm > 0) {
    const length = 5 + Math.min(1, voltsPerCm / 4) * 38
    context.strokeStyle = '#f4b93f'
    context.fillStyle = '#f4b93f'
    context.globalAlpha = focus === null || focus === 'push' ? 1 : 0.5
    context.lineWidth = focus === 'push' ? 3 : 2
    const arrows = Math.round(width / 70)
    for (let i = 0; i < arrows; i += 1) {
      const x = ((i + 0.5) * width) / arrows - length / 2
      const y = 13
      context.beginPath()
      context.moveTo(x, y)
      context.lineTo(x + length, y)
      context.stroke()
      context.beginPath()
      context.moveTo(x + length + 5, y)
      context.lineTo(x + length - 2, y - 4)
      context.lineTo(x + length - 2, y + 4)
      context.fill()
    }
    context.globalAlpha = 1
  }
}
