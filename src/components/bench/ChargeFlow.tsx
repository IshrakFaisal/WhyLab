import { useEffect, useMemo, useRef } from 'react'
import { useAnimationLoop } from '../../hooks/useAnimationLoop'
import type { Point } from './geometry'

interface Props {
  path: readonly Point[]
  current: number
  /** Drawing units per second for each ampere. Speed is proportional to current. */
  speedPerAmp: number
  spacing: number
  radius: number
  running: boolean
  /** Colours, when the dots are not electrons. */
  className?: string
}

/** Evenly spaced electrons moving along a wire. */
export function ChargeFlow({ path, current, speedPerAmp, spacing, radius, running, className = 'fill-amp stroke-amp/35' }: Props) {
  const group = useRef<SVGGElement>(null)
  const travelled = useRef(0)
  const route = useMemo(() => measure(path), [path])
  const count = Math.max(1, Math.floor(route.total / spacing))

  function place() {
    const dots = group.current?.children
    if (!dots) return
    for (let i = 0; i < dots.length; i += 1) {
      const { x, y } = pointAt(route, wrap(travelled.current + i * spacing, count * spacing))
      dots[i]!.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
    }
  }

  useEffect(place)
  useAnimationLoop((seconds) => {
    if (current === 0) return
    travelled.current = wrap(travelled.current + current * speedPerAmp * seconds, count * spacing)
    place()
  }, running)

  return (
    <g ref={group} className={className} strokeWidth={radius} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <circle key={i} r={radius} />
      ))}
    </g>
  )
}

/** Keeps a distance within one lap, whichever way it runs. */
const wrap = (distance: number, lap: number) => ((distance % lap) + lap) % lap

interface Route {
  path: readonly Point[]
  /** Distance from the start to each corner. */
  distances: number[]
  total: number
}

function measure(path: readonly Point[]): Route {
  const distances = [0]
  for (let i = 1; i < path.length; i += 1) {
    distances.push(distances[i - 1]! + Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y))
  }
  return { path, distances, total: distances.at(-1) ?? 0 }
}

function pointAt({ path, distances }: Route, distance: number): Point {
  let corner = 1
  while (corner < path.length - 1 && distances[corner]! < distance) corner += 1
  const [from, to] = [path[corner - 1]!, path[corner]!]
  const span = distances[corner]! - distances[corner - 1]!
  const share = span === 0 ? 0 : (distance - distances[corner - 1]!) / span
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
}
