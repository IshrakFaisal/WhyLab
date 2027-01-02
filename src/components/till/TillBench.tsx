import type { KeyboardEvent, ReactNode } from 'react'
import type { Till } from '../../engine/change/change'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Stage } from '../bench/Stage'

export interface Tray {
  name: string
  coins: readonly number[]
  /** good: no payment is shorter. bad: a shorter one exists. */
  verdict?: 'good' | 'bad'
}

interface Props {
  till: Till
  /** Leave out while there is nothing to pay. */
  amount?: number
  trays: readonly Tray[]
  label?: string
  caption?: ReactNode
  /** Lets the student drop coins. Only the listed ones still fit. */
  onDrop?: (coin: number) => void
  droppable?: readonly number[]
  /** A coin that has just been chosen, marked on the machine. */
  marked?: number
  below?: number
  children?: ReactNode
}

const WIDE = { width: 1000, side: 34, machine: 218, first: 262, tray: 62, step: 118, text: 24, face: 46, top: 78, display: 200, unit: 130 }
const TALL = { width: 400, side: 12, machine: 138, first: 166, tray: 42, step: 82, text: 14.5, face: 27, top: 52, display: 84, unit: 62 }
type Look = typeof WIDE

const METALS = ['url(#m-brass)', 'url(#m-silver)', 'url(#m-copper)']
/** Coins take turns in brass, silver and copper, from the largest down. */
const metalOf = (till: Till, coin: number) => METALS[(till.length - 1 - till.indexOf(coin)) % METALS.length]!

const total = (coins: readonly number[]) => coins.reduce((sum, coin) => sum + coin, 0)
const counted = (count: number) => `${count} ${count === 1 ? 'coin' : 'coins'}`

/** A machine with one tube for each kind of coin. Under it, each payment lies in a tray as long as the amount. */
export function TillBench({ till, amount, trays, label = 'Change machine', caption = 'Each coin in a tray is drawn as long as it is worth.', onDrop, droppable = [], marked, below = 0, children }: Props) {
  const l: Look = useMediaQuery('(max-width: 767px)') ? TALL : WIDE
  const room = l.width - 2 * l.side
  const unit = amount ? Math.min(l.unit, room / amount) : l.unit
  const height = l.first + (Math.max(1, trays.length) - 1) * l.step + l.tray + 12
  const tubes = [...till].reverse()
  const space = (room - l.display - l.text) / tubes.length
  return (
    <div>
      <Stage layout={{ width: l.width, height, strip: { x: 0, y: 0, width: l.width, height: 0 }, topWire: 0, rightWire: l.width }} label={label} caption={caption} below={below}>
        <rect x={l.side} y={10} width={room} height={l.machine - 10} rx={14} fill="url(#m-case)" className="stroke-bench-line" strokeWidth={2.5} />
        {tubes.map((coin, i) => (
          <Tube
            key={coin}
            coin={coin}
            x={l.side + l.text * 0.5 + space * (i + 0.5)}
            l={l}
            face={Math.min(l.face, space * 0.44)}
            metal={metalOf(till, coin)}
            marked={coin === marked}
            onDrop={onDrop && droppable.includes(coin) ? () => onDrop(coin) : undefined}
            closed={onDrop !== undefined && !droppable.includes(coin)}
          />
        ))}
        <g role="img" aria-label={amount ? `Amount to pay: ${amount}` : 'No amount set'}>
          <g aria-hidden="true">
            <rect x={l.width - l.side - l.display - l.text * 0.6} y={l.machine * 0.2} width={l.display} height={l.machine * 0.62} rx={9} className="fill-[#07171a] stroke-bench-line" strokeWidth={2} />
            <text x={l.width - l.side - l.display / 2 - l.text * 0.6} y={l.machine * 0.2 + l.text * 1.35} textAnchor="middle" fontSize={l.text * 0.9} className="fill-chalk-muted font-medium">
              to pay
            </text>
            <text x={l.width - l.side - l.display / 2 - l.text * 0.6} y={l.machine * 0.69} textAnchor="middle" fontSize={l.text * 2.9} className="fill-volt font-mono font-semibold">
              {amount ?? '–'}
            </text>
          </g>
        </g>
        {amount !== undefined && trays.map((tray, row) => <TrayRow key={tray.name} {...tray} till={till} amount={amount} unit={unit} y={l.first + row * l.step} l={l} />)}
      </Stage>
      {children}
    </div>
  )
}

const pressing = (act: () => void) => (event: KeyboardEvent) => {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  act()
}

interface TubeProps {
  coin: number
  x: number
  l: Look
  face: number
  metal: string
  marked: boolean
  onDrop?: () => void
  /** The student is paying, but this coin no longer fits. */
  closed: boolean
}

function Tube({ coin, x, l, face, metal, marked, onDrop, closed }: TubeProps) {
  const edges = 4
  const edge = (l.machine - l.top - face - 8) / (edges + 0.6)
  return (
    <g
      data-part="coin"
      transform={`translate(${x} ${l.top})`}
      role={onDrop ? 'button' : 'img'}
      tabIndex={onDrop ? 0 : undefined}
      aria-label={onDrop ? `Pay a ${coin}` : `Coin of ${coin}${closed ? ', too big now' : ''}`}
      onClick={onDrop}
      onKeyDown={onDrop && pressing(onDrop)}
      className={onDrop ? 'group cursor-pointer select-none' : undefined}
      opacity={closed ? 0.38 : 1}
    >
      {onDrop && <rect x={-face * 1.12} y={-face * 1.14} width={face * 2.24} height={l.machine - l.top + face * 0.9} fill="transparent" />}
      <g aria-hidden="true">
        {Array.from({ length: edges }, (_, i) => (
          <rect key={i} x={-face * 0.94} y={face + 3 + i * edge} width={face * 1.88} height={edge - 1.5} rx={edge * 0.3} fill={metal} stroke="#07171a" strokeWidth={1} />
        ))}
        <circle r={face} fill={metal} stroke="#07171a" strokeWidth={2} />
        <circle r={face * 0.8} fill="none" stroke="#07171a" strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="1.5 3.5" />
        {(onDrop || marked) && <circle r={face + 4} fill="none" className="stroke-volt opacity-80 transition-opacity group-hover:opacity-100" strokeWidth={marked ? 5 : 3} />}
        <text y={face * 0.33} textAnchor="middle" fontSize={face * (coin > 9 ? 0.86 : 1)} className="fill-bench font-extrabold">
          {coin}
        </text>
      </g>
      <rect className="focus-frame stroke-chalk" x={-face * 1.2} y={-face * 1.2} width={face * 2.4} height={l.machine - l.top + face} rx={10} fill="none" strokeWidth={3} />
    </g>
  )
}

function TrayRow({ name, coins, verdict, till, amount, unit, y, l }: Tray & { till: Till; amount: number; unit: number; y: number; l: Look }) {
  const length = amount * unit
  const left = amount - total(coins)
  const list = coins.length ? coins.join(' + ') : 'empty'
  const marks = unit >= 9 ? Array.from({ length: amount - 1 }, (_, i) => i + 1) : []
  const colour = verdict === 'bad' ? 'fill-[#ff9d7e]' : verdict === 'good' ? 'fill-ohm' : 'fill-chalk'
  let at = l.side
  return (
    <g role="img" aria-label={`${name}: ${list}. ${counted(coins.length)}${left > 0 ? `, ${left} still to pay` : ''}`}>
      <g aria-hidden="true">
        <text x={l.side} y={y - l.text * 0.45} fontSize={l.text} className="fill-chalk-muted font-semibold">
          {name}
        </text>
        <text x={l.width - l.side} y={y - l.text * 0.45} textAnchor="end" fontSize={l.text * 1.05} className={`font-bold ${colour}`}>
          {verdict === 'bad' ? '✕ ' : verdict === 'good' ? '✓ ' : ''}
          {left > 0 ? `${left} to go` : counted(coins.length)}
        </text>
        <rect x={l.side - 4} y={y} width={length + 8} height={l.tray} rx={8} className="fill-[#07171a] stroke-bench-line" strokeWidth={2} />
        {marks.map((mark) => (
          <path key={mark} d={`M${l.side + mark * unit} ${y + l.tray - 9}v9`} className="stroke-bench-line" strokeWidth={1.5} />
        ))}
        {coins.map((coin, i) => {
          const [x, width] = [at, coin * unit]
          at += width
          return (
            <g key={`${i}-${coin}`} className="animate-drop motion-reduce:animate-none" style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
              <rect x={x + 1} y={y + 5} width={Math.max(2, width - 2)} height={l.tray - 10} rx={Math.min(7, width / 4)} fill={metalOf(till, coin)} stroke="#07171a" strokeWidth={1.5} />
              {width > l.text * (coin > 9 ? 1.25 : 0.72) && (
                <text x={x + width / 2} y={y + l.tray / 2 + l.text * 0.38} textAnchor="middle" fontSize={l.text * 1.08} className="fill-bench font-extrabold">
                  {coin}
                </text>
              )}
            </g>
          )
        })}
      </g>
    </g>
  )
}
