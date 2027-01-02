import type { Line } from '../../simulations/newton-raphson/lines'
import { formatReading } from '../../utils/format'

const INK = { x: 'text-amp-ink', f: 'text-volt-ink', s: 'text-ohm-ink' }

/** x for the guess, f for the curve's height there, s for its slope. */
export const Letter = ({ q }: { q: keyof typeof INK }) => <i className={`font-math font-semibold ${INK[q]}`}>{q}</i>

/** The guess the line leads to. */
export const Next = () => (
  <span className="font-math font-semibold whitespace-nowrap text-amp-ink">
    <i>x</i>
    <sub className="font-sans text-[0.5em] font-bold">next</sub>
  </span>
)

/** f over s, as a fraction. */
export const Ratio = () => (
  <span className="inline-flex flex-col items-center align-middle leading-none">
    <span className="border-b-2 border-ink px-1.5 pb-0.5">
      <Letter q="f" />
    </span>
    <span className="px-1.5 pt-0.5">
      <Letter q="s" />
    </span>
  </span>
)

/** Brackets round anything negative, so no two signs stand side by side. */
const safe = (value: number) => (value < 0 ? `(${formatReading(value)})` : formatReading(value))

/** The step, with one line's own numbers underneath. */
export function LiveStep({ line: { x, height, slope, next } }: { line: Line }) {
  const level = slope === 0
  return (
    <div className="text-center">
      <p className="text-3xl leading-none" role="img" aria-label="Next x equals x minus f divided by s">
        <Next /> = <Letter q="x" /> − <Ratio />
      </p>
      <p className="mt-3 font-mono text-[15px]">
        {formatReading(x)} − {safe(height)} ÷ {safe(slope)} {level ? 'has no answer' : '='}{' '}
        {!level && <strong className="text-lg text-amp-ink">{formatReading(next)}</strong>}
      </p>
    </div>
  )
}
