import type { SceneProps } from '../../lessons/second-way/way'
import { type Bag, dearestFirst, fill, type Heap, HEAPS, mostWorth, priceOf, WEIGHTS } from '../../simulations/greedy/bag'
import { Label } from './shared'

const WIDE = { width: 1000, kilo: 74, coin: 23, gap: 60, shelf: 232, bag: 540, text: 23 }
const TALL = { width: 400, kilo: 33, coin: 13, gap: 20, shelf: 138, bag: 348, text: 14 }

export const SPICE: Record<Heap, string> = { A: '#e3a62f', B: '#c4562f', C: '#8fa84a' }

/** Each heap as a block: weight across, price per kg up. The bag below is filled from the tallest block down. */
export function BagScene({ settings, hide, tall }: SceneProps<Bag>) {
  const l = tall ? TALL : WIDE
  const order = dearestFirst(settings)
  const parts = fill(settings, order)
  const shown = hide === false
  const total = HEAPS.reduce((sum, heap) => sum + WEIGHTS[heap], 0) * l.kilo + 2 * l.gap
  const bagWidth = settings.bag * l.kilo
  const left = (l.width - bagWidth) / 2
  let shelfX = (l.width - total) / 2
  let bagX = left

  return (
    <>
      <path d={`M${l.width * 0.03} ${l.shelf}H${l.width * 0.97}`} className="stroke-chalk-muted" strokeWidth={l.text * 0.16} strokeLinecap="round" />
      {HEAPS.map((heap) => {
        const kg = WEIGHTS[heap]
        const price = priceOf(settings, heap)
        const used = shown ? parts.find((part) => part.heap === heap)!.kg : 0
        const [x, width, height] = [shelfX, kg * l.kilo, price * l.coin]
        shelfX += width + l.gap
        return (
          <g key={heap} role="img" aria-label={`Heap ${heap}: ${kg} kilograms at ${price} per kilogram${shown ? `, ${used} in the bag` : ''}`}>
            <g aria-hidden="true">
              <rect x={x} y={l.shelf - height} width={width} height={height} fill={SPICE[heap]} fillOpacity={0.16} stroke={SPICE[heap]} strokeWidth={2} strokeDasharray="6 5" />
              <rect x={x + used * l.kilo} y={l.shelf - height} width={width - used * l.kilo} height={height} fill={SPICE[heap]} />
              <Label x={x + width / 2} y={l.shelf - height - l.text * 0.45} size={l.text * 0.95} figure>
                {price}
                {heap === 'A' ? '/kg' : ' per kg'}
              </Label>
              <Label x={x + width / 2} y={l.shelf + l.text * 1.35} size={l.text}>
                {heap}, {kg} kg
              </Label>
            </g>
          </g>
        )
      })}

      <g role="img" aria-label={shown ? `Bag of ${settings.bag} kilograms, worth ${mostWorth(settings)}` : `Empty bag for ${settings.bag} kilograms`}>
        <g aria-hidden="true">
          {shown &&
            parts.map(({ heap, kg }) => {
              const [x, width, height] = [bagX, kg * l.kilo, priceOf(settings, heap) * l.coin]
              bagX += width
              return (
                kg > 0 && (
                  <g key={heap}>
                    <rect x={x} y={l.bag - height} width={width} height={height} fill={SPICE[heap]} className="stroke-bench" strokeWidth={1.5} />
                    {Array.from({ length: kg - 1 }, (_, i) => (
                      <path key={i} d={`M${x + (i + 1) * l.kilo} ${l.bag - height}V${l.bag}`} className="stroke-bench/35" strokeWidth={1} />
                    ))}
                    <text x={x + width / 2} y={l.bag - height / 2 + l.text * 0.35} textAnchor="middle" fontSize={Math.min(l.text, height * 0.9)} className="fill-bench font-extrabold">
                      {heap}
                    </text>
                  </g>
                )
              )
            })}
          <path
            d={`M${left - 5} ${l.bag - 9 * l.coin}V${l.bag + 4}H${left + bagWidth + 5}V${l.bag - 9 * l.coin}`}
            fill="none"
            stroke="#dca65c"
            strokeWidth={l.text * 0.28}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {!shown && (
            <text x={l.width / 2} y={l.bag - 3.6 * l.coin} textAnchor="middle" fontSize={l.text * 2.4} className="fill-volt font-extrabold">
              ?
            </text>
          )}
          <Label x={l.width / 2} y={l.bag + l.text * 1.6} size={l.text}>
            Bag, {settings.bag} kg
          </Label>
          {shown && (
            <Label x={l.width / 2} y={l.bag + l.text * 3.1} size={l.text * 1.25} tone="V" figure>
              worth {mostWorth(settings)}
            </Label>
          )}
        </g>
      </g>
    </>
  )
}
