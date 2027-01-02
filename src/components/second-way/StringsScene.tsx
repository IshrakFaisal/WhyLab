import { useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import type { SceneProps } from '../../lessons/second-way/way'
import { type Ball, BALLS, hang, reachOf, type Strings } from '../../simulations/dijkstra/strings'
import { formatQuantity } from '../../utils/format'
import { Label } from './shared'

const WIDE = { text: 21, r: 23, cm: 5.9, table: 612, x: { A: 450, B: 270, C: 640, D: 440 }, ruler: 96, right: 960 }
const TALL = { text: 14, r: 15, cm: 3.5, table: 376, x: { A: 226, B: 135, C: 318, D: 228 }, ruler: 44, right: 392 }
const TOP = 90
/** How high a string is drawn when both its balls lie on the table, in lines of text. */
const ARCH: Record<string, number> = { BC: 7, BD: 0.8, CD: 0.8 }
/** How far along each string its length is written, so no two labels meet. */
const MARK: Record<string, number> = { AB: 0.3, AC: 0.3, BC: 0.22, BD: 0.4, CD: 0.3 }
/** The lowest the hand goes. No string is shorter, so every other ball still lies on the table. */
const LOWEST = 10

/** Balls joined by strings, lifted off a table by ball A. Heights are true. The net stays on the table until the student has answered. The sideways spread is only so each string can be seen. */
export function StringsScene({ settings, hide, tall }: SceneProps<Strings>) {
  const l = tall ? TALL : WIDE
  const seen = hide ? { ...settings, lift: LOWEST } : settings
  const { heights, strings } = hang(seen)
  const reach = reachOf(settings)
  const shown = useHeights(heights)
  const y = (ball: Ball) => l.table - l.r - shown[ball] * l.cm
  const line = l.text * 0.2
  /** Notes go beside a hanging ball, or under the table. */
  const place = (ball: Ball, up: boolean) => {
    if (ball === 'A') return { x: 0, y: -l.r * 2.9, anchor: 'middle' as const }
    if (!up) return { x: 0, y: l.r + l.text * 1.9, anchor: 'middle' as const }
    if (ball === 'D') return { x: 0, y: l.r + l.text * 1.1, anchor: 'middle' as const }
    return ball === 'B' ? { x: -l.r * 1.4, y: l.text * 0.35, anchor: 'end' as const } : { x: l.r * 1.4, y: l.text * 0.35, anchor: 'start' as const }
  }

  return (
    <>
      {/* The table and a ruler standing on it */}
      <rect x={l.ruler - l.text * 2} y={l.table} width={l.right - l.ruler + l.text * 2} height={l.text * 0.8} rx={4} fill="url(#m-steel)" />
      <path d={`M${l.ruler} ${l.table}V${l.table - l.r - TOP * l.cm}`} className="stroke-chalk-muted" strokeWidth={2} />
      {[0, 20, 40, 60, 80].map((cm) => (
        <g key={cm}>
          <path d={`M${l.ruler} ${l.table - l.r - cm * l.cm}h${l.text * 0.6}`} className="stroke-chalk-muted" strokeWidth={2} />
          <Label x={l.ruler - 6} y={l.table - l.r - cm * l.cm + l.text * 0.33} size={l.text * 0.85} tone="quiet" anchor="end" figure>
            {cm}
          </Label>
        </g>
      ))}

      {strings.map(({ from, to, length, tight }) => {
        const [a, b] = [
          { x: l.x[from], y: y(from) },
          { x: l.x[to], y: y(to) },
        ]
        // Slack strings droop by their spare length, without going through the table.
        const spare = length - Math.abs(shown[from] - shown[to])
        const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        const lying = heights[from] === 0 && heights[to] === 0
        const droop = tight ? 0 : lying ? -ARCH[from + to]! * l.text : Math.min(l.table - l.r * 0.3 - middle.y, 14 + spare * l.cm * 0.55)
        const t = from + to === 'BC' && !lying ? 0.45 : MARK[from + to]!
        const tag = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + 4 * t * (1 - t) * droop }
        return (
          <g key={from + to} role="img" aria-label={`String ${from} to ${to}, ${length} centimetres, ${tight ? 'tight' : 'slack'}`}>
            <path
              d={`M${a.x} ${a.y}Q${middle.x} ${middle.y + droop * 2} ${b.x} ${b.y}`}
              className={`fill-none ${tight ? 'stroke-volt' : 'stroke-wire'}`}
              strokeWidth={tight ? line * 1.15 : line * 0.7}
              strokeDasharray={tight ? undefined : `${line * 2} ${line * 1.6}`}
            />
            <rect x={tag.x - l.text * 0.85} y={tag.y - l.text * 0.68} width={l.text * 1.7} height={l.text * 1.36} rx={4} className={tight ? 'fill-volt' : 'fill-bench stroke-wire'} strokeWidth={1.5} />
            <text x={tag.x} y={tag.y + l.text * 0.34} textAnchor="middle" fontSize={l.text} className={`font-mono font-semibold ${tight ? 'fill-bench' : 'fill-chalk'}`} aria-hidden="true">
              {length}
            </text>
          </g>
        )
      })}

      {BALLS.map((ball) => {
        const up = seen.lift - reach[ball]
        const secret = hide === 'all' ? ball !== 'A' : hide === 'result' && ball === 'D'
        const note = secret ? '?' : ball === 'A' ? 'held here' : up > 0 ? `${formatQuantity(reach[ball])} below` : 'on the table'
        return (
          <g key={ball} transform={`translate(${l.x[ball]} ${y(ball)})`} role="img" aria-label={`Ball ${ball}: ${secret ? 'unknown' : note}`}>
            {ball === 'A' && (
              <g transform={`scale(${l.r / 23})`}>
                <path d="M0 -18V-46" className="stroke-wire" strokeWidth={6} />
                <rect x={-30} y={-58} width={60} height={14} rx={7} fill="url(#m-brass)" stroke="#07171a" strokeWidth={2} />
              </g>
            )}
            <circle r={l.r} fill="url(#m-brass)" stroke="#07171a" strokeWidth={2} />
            <text y={l.r * 0.38} textAnchor="middle" fontSize={l.r * 1.1} className="fill-bench font-extrabold" aria-hidden="true">
              {ball}
            </text>
            <g aria-hidden="true">
              <Label {...place(ball, up > 0)} size={l.text} tone={up > 0 && ball !== 'A' ? 'V' : 'quiet'}>
                {note}
              </Label>
            </g>
          </g>
        )
      })}
    </>
  )
}

/** Each ball glides to its new height. */
function useHeights(heights: Record<Ball, number>): Record<Ball, number> {
  const instant = useReducedMotion()
  return {
    A: useSmoothed(heights.A, instant),
    B: useSmoothed(heights.B, instant),
    C: useSmoothed(heights.C, instant),
    D: useSmoothed(heights.D, instant),
  }
}
