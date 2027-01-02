const WIDTH = 360
const HEIGHT = 200
const [LEFT, RIGHT, TOP, BOTTOM] = [64, 12, 26, 38]
/** The scale ends where the computer's own rounding begins. */
const FLOOR = -13
const TICKS = [0, -3, -6, -9, -12]

const power = (exponent: number) => (exponent ? `0.${'0'.repeat(-exponent - 1)}1` : '1')
const NAMES: Record<number, string> = { 0: '1', [-3]: '10⁻³', [-6]: '10⁻⁶', [-9]: '10⁻⁹', [-12]: '10⁻¹²' }

/** How far each guess is from the crossing. Each step down the side is a thousand times smaller. */
export function GapPlot({ gaps, rounds = 6 }: { gaps: readonly number[]; rounds?: number }) {
  const last = Math.max(rounds, gaps.length - 1)
  const top = Math.max(1, Math.ceil(Math.log10(Math.max(1, ...gaps))))
  const x = (round: number) => LEFT + 12 + (round / last) * (WIDTH - LEFT - RIGHT - 24)
  const y = (gap: number) => TOP + ((top - Math.min(top, Math.max(FLOOR, Math.log10(gap || 1e-300)))) / (top - FLOOR)) * (HEIGHT - TOP - BOTTOM)
  const points = gaps.map((gap, round) => ({ x: x(round), y: y(gap) }))
  const spoken = gaps.map((gap, round) => `after ${round}, ${gap < 1e-12 ? 'too small to measure' : Number(gap.toPrecision(2))}`).join('; ')
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full font-sans" role="img" aria-label={`Distance from the crossing by lines followed: ${spoken}`}>
      <g aria-hidden="true">
        <rect x={LEFT} y={TOP} width={WIDTH - LEFT - RIGHT} height={HEIGHT - TOP - BOTTOM} className="fill-white" />
        <g className="fill-muted text-[12px]">
          <text x={0} y={12} className="font-medium">
            distance from the crossing
          </text>
          {TICKS.map((tick) => (
            <g key={tick}>
              <path d={`M${LEFT} ${y(Number(power(tick)))}H${WIDTH - RIGHT}`} className="stroke-line" />
              <text x={LEFT - 8} y={y(Number(power(tick))) + 4} textAnchor="end">
                {NAMES[tick]}
              </text>
            </g>
          ))}
          {Array.from({ length: last + 1 }, (_, round) => (last > 12 && round % 5 ? null : round)).map(
            (round) =>
              round !== null && (
                <text key={round} x={x(round)} y={HEIGHT - BOTTOM + 16} textAnchor="middle">
                  {round}
                </text>
              ),
          )}
          <text x={WIDTH - RIGHT} y={HEIGHT - 4} textAnchor="end" className="font-medium">
            lines followed
          </text>
        </g>
        <path d={points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')} className="fill-none stroke-amp-ink" strokeWidth={2} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={last > 12 ? 2.5 : 5} className="fill-amp-ink stroke-white" strokeWidth={last > 12 ? 1 : 2} />
        ))}
      </g>
    </svg>
  )
}
