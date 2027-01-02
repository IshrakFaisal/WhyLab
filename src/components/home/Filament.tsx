import { useEffect, useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { MAX_CELLS } from '../../simulations/ohms-law/bench'
import { CellStack } from '../bench/CellStack'
import { ChargeFlow } from '../bench/ChargeFlow'
import { type Point, stackTop } from '../bench/geometry'
import { KnifeSwitch } from '../bench/KnifeSwitch'
import { Wire } from '../bench/Wire'

type Curve = readonly [number, number, number, number, number, number]

const START: Point = { x: 176, y: 150 }
/** "why?" in one stroke: two control points and an end point for each bend. */
const BENDS: readonly Curve[] = [
  // w
  [178, 200, 186, 250, 212, 250],
  [240, 250, 250, 208, 252, 164],
  [256, 210, 264, 250, 290, 250],
  [322, 250, 336, 200, 330, 150],
  // h
  [340, 176, 366, 168, 384, 138],
  [414, 92, 414, 40, 394, 40],
  [372, 40, 368, 90, 368, 140],
  [368, 180, 367, 215, 366, 250],
  [368, 196, 392, 156, 418, 156],
  [448, 156, 444, 192, 444, 222],
  [444, 244, 454, 252, 468, 248],
  // y
  [490, 240, 500, 196, 502, 156],
  [500, 204, 508, 248, 534, 248],
  [564, 248, 576, 200, 580, 152],
  [578, 220, 574, 288, 552, 326],
  [534, 354, 502, 342, 508, 310],
  [514, 278, 566, 258, 612, 226],
  // ?
  [652, 196, 640, 140, 640, 108],
  [640, 56, 740, 44, 744, 106],
  [748, 156, 690, 160, 690, 214],
  [690, 226, 690, 236, 690, 250],
]
const FILAMENT = trace(START, BENDS)
const WORD = `M${START.x} ${START.y}${BENDS.map((bend) => `C${bend.join(' ')}`).join('')}`

/** Widths of the faint layers that add up to a soft glow. */
const HALO = [76, 66, 57, 49, 42, 36, 31, 26, 22, 18, 15]

const LAYOUT = { battery: { x: 66, bottom: 352, cellWidth: 62, cellHeight: 27 } }
const TOP = stackTop(LAYOUT, MAX_CELLS)
const DOT: Point = { x: 690, y: 262 }
const RETURN = 388
const SWITCH = { start: 330, end: 400, scale: 1 }
/** The whole drawing shrinks on a phone, so the switch is drawn larger to stay readable and easy to tap. */
const PHONE_SWITCH = { start: 310, end: 425, scale: 1.7 }
const at = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))
/** Electrons leave the battery's negative end, so they reach the word from its question mark. */
const ROUTE = [...at([66, 352], [66, RETURN], [DOT.x, RETURN]), ...[...FILAMENT].reverse(), ...at([176, 92], [66, 92], [66, TOP])]

/** The question this app is about, bent from heating wire. An illustration: nothing here is measured. */
export function Filament() {
  const reducedMotion = useReducedMotion()
  const knife = useMediaQuery('(max-width: 767px)') ? PHONE_SWITCH : SWITCH
  const [closed, setClosed] = useState(false)

  // Closes itself once, so the first thing a visitor sees is the wire warming up.
  useEffect(() => {
    const timer = setTimeout(() => setClosed(true), 450)
    return () => clearTimeout(timer)
  }, [])

  const heat = { opacity: closed ? 1 : 0, transition: reducedMotion ? 'none' : `opacity ${closed ? '1400ms' : '700ms'} ease-out` }
  const wire = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 800 430" role="group" aria-label="The word why, bent from heating wire and joined to a battery" className="on-bench block w-full overflow-visible">
      <ellipse cx={440} cy={190} rx={430} ry={300} fill="url(#m-heat)" style={{ ...heat, opacity: closed ? 0.75 : 0 }} />

      <Wire width={8} points={at([66, 352], [66, RETURN], [knife.start, RETURN])} />
      <Wire width={8} points={at([knife.end, RETURN], [DOT.x, RETURN], [DOT.x, DOT.y])} />
      <Wire width={8} voltage={12} points={at([66, TOP], [66, 92], [START.x, 92], [START.x, START.y - 4])} />

      <path d={WORD} {...wire} stroke="#000" strokeWidth={11} opacity={0.3} transform="translate(0 9)" />
      <path d={WORD} {...wire} stroke="#b9b3a7" strokeWidth={8} />
      <g style={heat}>
        {HALO.map((width) => (
          <path key={width} d={WORD} {...wire} stroke="#ff6a24" strokeWidth={width} opacity={0.055} />
        ))}
        <path d={WORD} {...wire} stroke="#ff9a45" strokeWidth={9} />
        <path d={WORD} {...wire} stroke="#fff1cd" strokeWidth={4} />
      </g>
      <ChargeFlow path={ROUTE} current={closed ? 2.5 : 0} speedPerAmp={34} spacing={27} radius={3.6} running={!reducedMotion} />

      <circle cx={START.x} cy={START.y - 6} r={11} fill="url(#m-brass)" stroke="#5d3a18" />
      <circle cx={DOT.x} cy={DOT.y} r={16} fill="url(#m-brass)" stroke="#5d3a18" />
      <CellStack layout={LAYOUT} cells={MAX_CELLS} />
      <KnifeSwitch {...knife} y={RETURN} closed={closed} onToggle={() => setClosed(!closed)} hint name="Heat the wire" />
    </svg>
  )
}

/** Turns the bends into short straight steps, for the electrons to follow. */
function trace(start: Point, bends: readonly Curve[]): Point[] {
  const points = [start]
  for (const [ax, ay, bx, by, x, y] of bends) {
    const from = points.at(-1)!
    for (let step = 1; step <= 10; step += 1) {
      const t = step / 10
      const u = 1 - t
      const mix = (p0: number, p1: number, p2: number, p3: number) => u ** 3 * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t ** 3 * p3
      points.push({ x: mix(from.x, ax, bx, x), y: mix(from.y, ay, by, y) })
    }
  }
  return points
}

