import type { SceneProps } from '../../lessons/second-way/way'
import { cornerSide, type Field, nextSide, otherSide } from '../../simulations/newton-raphson/field'
import { formatReading } from '../../utils/format'
import { Label } from './shared'

const WIDE = { metre: 43, text: 23, field: { x: 84, y: 96 }, square: { x: 620, y: 96 } }
const TALL = { metre: 27, text: 14, field: { x: 54, y: 44 }, square: { x: 92, y: 274 } }

const short3 = (value: number) => formatReading(Number(value.toFixed(3)))

/** A field and the square made from it. The strip beyond the short side is cut in two, and one half moves round. */
export function FieldScene({ settings, hide, tall }: SceneProps<Field>) {
  const l = tall ? TALL : WIDE
  const [long, short] = [Math.max(settings.width, otherSide(settings)), Math.min(settings.width, otherSide(settings))]
  const side = nextSide(settings)
  const half = cornerSide(settings)
  const unknown = hide !== false
  const m = (value: number) => value * l.metre
  const { field, square } = l
  const edge = { stroke: '#07171a', strokeWidth: 2 }
  const middle = square.x + m(side) / 2
  return (
    <>
      <g role="img" aria-label={`A field ${short3(long)} metres by ${short3(short)} metres, ${settings.area} square metres`}>
        <g aria-hidden="true">
          <rect x={field.x} y={field.y} width={m(short)} height={m(short)} fill="url(#m-brass)" {...edge} />
          <rect x={field.x + m(short)} y={field.y} width={m(half)} height={m(short)} fill="url(#m-brass)" {...edge} />
          <rect x={field.x + m(short + half)} y={field.y} width={m(half)} height={m(short)} className="fill-amp" {...edge} />
          <Label x={field.x + m(long) / 2} y={field.y - l.text * 0.6} size={l.text} figure>
            {short3(long)} m
          </Label>
          <Label x={field.x - l.text * 0.5} y={field.y + m(short) / 2 + l.text * 0.35} size={l.text} anchor="end" figure>
            {short3(short)}
          </Label>
          <Label x={field.x} y={field.y + m(short) + l.text * 1.4} size={l.text} anchor="start" tone="quiet">
            The field: {settings.area} m²
          </Label>
        </g>
      </g>
      {unknown ? (
        <g role="img" aria-label="The new square is not shown yet">
          <g aria-hidden="true">
            <rect x={square.x} y={square.y} width={m(5)} height={m(5)} className="fill-none stroke-chalk-muted" strokeWidth={2.5} strokeDasharray="10 8" />
            <Label x={square.x + m(2.5)} y={square.y + m(2.5) + l.text} size={l.text * 2.6} tone="I" figure>
              ?
            </Label>
            <Label x={square.x + m(2.5)} y={square.y - l.text * 0.6} size={l.text}>
              The new square
            </Label>
          </g>
        </g>
      ) : (
        <g role="img" aria-label={`The new square has sides of ${short3(side)} metres. Its empty corner is ${short3(half * half)} square metres`}>
          <g aria-hidden="true">
            <rect x={square.x + m(short)} y={square.y + m(short)} width={m(half)} height={m(half)} className="fill-none stroke-ember" strokeWidth={half > 0.02 ? 3 : 0} strokeDasharray="6 4" />
            <rect x={square.x} y={square.y} width={m(short)} height={m(short)} fill="url(#m-brass)" {...edge} />
            <rect x={square.x + m(short)} y={square.y} width={m(half)} height={m(short)} fill="url(#m-brass)" {...edge} />
            <rect x={square.x} y={square.y + m(short)} width={m(short)} height={m(half)} className="fill-amp" {...edge} />
            <Label x={middle} y={square.y - l.text * 0.6} size={l.text} tone="I" figure>
              {short3(side)} m
            </Label>
            <Label x={middle} y={square.y + m(side) + l.text * 1.4} size={l.text} tone="quiet">
              Empty corner: {short3(half * half)} m²
            </Label>
          </g>
        </g>
      )}
    </>
  )
}
