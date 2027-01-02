import { useEffect, useRef } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import { formatCurrent } from '../../utils/format'

interface Props {
  main: number
  first: number
  second: number
  counts: boolean
  running: boolean
}

interface Electron {
  lane: number
  /** 0 is the main wire, 1 and 2 are the branches. */
  wire: 0 | 1 | 2
  /** Distance along that wire, in px. */
  along: number
}

interface World {
  width: number
  height: number
  electrons: Electron[]
  /** Per lane: distance since an electron last entered, and the share owed to branch 1. */
  gap: number[]
  owed: number[]
}

const LANES = 4
const SPACING = 34
const FORK = 0.38 // share of the width before the fork
const BEND = 0.56 // where the branches run straight again

/**
 * An illustration of the fork. Each electron that reaches it is sent down one branch, in the
 * proportion the circuit model gives, so none appear or vanish on the way.
 */
export function ForkStrip({ main, first, second, counts, running }: Props) {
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
    if (seconds > 0 && main > 0) advance(world.current, [main, first, second], seconds)
    context.setTransform(density, 0, 0, density, 0, 0)
    draw(context, world.current, counts && main > 0 ? [main, first, second] : null)
  }

  useEffect(() => render(0))
  useAnimationLoop(render, running)

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={
        main === 0
          ? 'The fork: no charge is flowing.'
          : `The fork: ${formatCurrent(main)} amperes arrive, ${formatCurrent(first)} leave along branch 1 and ${formatCurrent(second)} along branch 2.`
      }
      className="size-full"
    />
  )
}

const lengths = ({ width }: World) => [width * FORK, width * (1 - FORK), width * (1 - FORK)] as const

function createWorld(width: number, height: number): World {
  const world: World = { width, height, electrons: [], gap: [], owed: [] }
  for (let lane = 0; lane < LANES; lane += 1) {
    const offset = (lane * SPACING * 0.37) % SPACING
    world.gap.push(offset)
    world.owed.push(lane / LANES)
    lengths(world).forEach((length, wire) => {
      for (let along = offset; along < length; along += SPACING) world.electrons.push({ lane, wire: wire as 0 | 1 | 2, along })
    })
  }
  return world
}

function advance(world: World, currents: readonly [number, number, number], seconds: number) {
  const pace = world.width > 500 ? 26 : 15 // px per second for each ampere
  const length = lengths(world)
  const [main, first] = currents
  for (const electron of world.electrons) {
    electron.along += currents[electron.wire] * pace * seconds
    if (electron.wire === 0 && electron.along >= length[0]) {
      const owed = world.owed[electron.lane]! + first / main
      electron.wire = owed >= 1 - 1e-9 ? 1 : 2
      world.owed[electron.lane] = electron.wire === 1 ? Math.max(0, owed - 1) : owed
      electron.along = ((electron.along - length[0]) * currents[electron.wire]) / main
    }
  }
  world.electrons = world.electrons.filter((e) => e.along < length[e.wire])
  for (let lane = 0; lane < LANES; lane += 1) {
    world.gap[lane]! += main * pace * seconds
    while (world.gap[lane]! >= SPACING) {
      world.gap[lane]! -= SPACING
      world.electrons.push({ lane, wire: 0, along: world.gap[lane]! })
    }
  }
}

/** Height of a branch's centre line: smooth from the fork to the straight part. */
function centre({ width, height }: World, wire: 0 | 1 | 2, x: number): number {
  const middle = height / 2
  if (wire === 0) return middle
  const t = Math.min(1, Math.max(0, (x / width - FORK) / (BEND - FORK)))
  return middle + (wire === 1 ? -1 : 1) * height * 0.29 * t * t * (3 - 2 * t)
}

function draw(context: CanvasRenderingContext2D, world: World, counts: readonly [number, number, number] | null) {
  const { width, height, electrons } = world
  const thickness = height * 0.27
  context.clearRect(0, 0, width, height)

  context.strokeStyle = '#2f6068'
  context.lineWidth = thickness
  context.lineJoin = 'round'
  for (const wire of [1, 2] as const) {
    context.beginPath()
    context.moveTo(0, height / 2)
    for (let x = width * FORK; x <= width; x += 6) context.lineTo(x, centre(world, wire, x))
    context.lineTo(width, centre(world, wire, width))
    context.stroke()
  }

  context.fillStyle = '#6fc6ff'
  for (const { lane, wire, along } of electrons) {
    const x = wire === 0 ? along : width * FORK + along
    const y = centre(world, wire, x) + ((lane + 0.5) / LANES - 0.5) * thickness * 0.82
    context.beginPath()
    context.arc(x, y, 3.8, 0, Math.PI * 2)
    context.fill()
  }

  if (!counts) return
  const size = width > 500 ? 15 : 12
  context.font = `500 ${size}px "Spline Sans Mono Variable", monospace`
  context.textAlign = 'center'
  const gates: [number, number, number][] = [
    [0.2, centre(world, 0, 0), height / 2 - thickness / 2 - 14],
    [0.78, centre(world, 1, width), height * 0.45],
    [0.78, centre(world, 2, width), height * 0.45 + size * 1.35],
  ]
  gates.forEach(([share, y, textY], wire) => {
    context.setLineDash([5, 5])
    context.strokeStyle = '#e8ecee'
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(width * share, y - thickness / 2 - 5)
    context.lineTo(width * share, y + thickness / 2 + 5)
    context.stroke()
    context.setLineDash([])
    context.fillStyle = '#e8ecee'
    const arrow = wire === 0 ? '' : wire === 1 ? '↑ ' : '↓ '
    context.fillText(`${arrow}${formatCurrent(counts[wire]!)} C ${width > 500 ? 'each second' : 'per s'}`, width * share, textY)
  })
}
