import { useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import type { SceneProps } from '../../lessons/second-way/way'
import { type Beam, BOX_WEIGHTS, boxBalance, matches, ohmsOf, singleBalance } from '../../simulations/thevenin/beam'
import { formatQuantity } from '../../utils/format'
import { Label } from './shared'

const WIDE = { text: 20, left: 110, right: 890, beams: [132, 478], cord: 56, thick: 36, string: 22, block: 84, perUnit: 10 }
const TALL = { text: 13, left: 42, right: 358, beams: [80, 322], cord: 34, thick: 23, string: 13, block: 50, perUnit: 7.2 }
const MARKS = Array.from({ length: 19 }, (_, mark) => mark)
const near = (value: number) => formatQuantity(Number(value.toFixed(2)))

export function BeamScene({ settings, hide, twin, tall }: SceneProps<Beam>) {
  const l = tall ? TALL : WIDE
  const { text } = l
  const { load, mark, weight } = settings
  const empty = weight === 0
  const at = (value: number) => l.left + ((l.right - l.left) * value) / 18
  const same = !empty && matches(settings)
  const top = boxBalance(load)
  const unknown = hide === 'result'
  const loads = load > 0 ? [{ mark: 0, weight: load, added: true }] : []
  const beams = [
    { name: twin ? 'The sealed box' : 'Two weights', y: l.beams[0]!, balance: top, weights: [...BOX_WEIGHTS.map((w) => ({ ...w, added: false })), ...loads] },
    { name: twin ? 'Its stand-in' : 'Your single weight', y: l.beams[1]!, balance: empty ? null : singleBalance(settings), weights: empty ? [] : [{ mark, weight, added: false }, ...loads] },
  ]
  return (
    <>
      {!unknown && !empty && (
        <path d={`M${at(top)} ${l.beams[0]! - l.cord}V${l.beams[1]! + text * 2}`} className={same ? 'stroke-ohm' : 'stroke-volt'} strokeWidth={2.5} strokeDasharray="4 8" />
      )}
      {beams.map(({ name, y, balance, weights }, i) => (
        <g key={i}>
          <Label x={l.left - text * 1.2} y={y - l.cord - text * 1.75} size={text} anchor="start">
            {name}
          </Label>
          <Bar y={y} at={at} l={l} />
          <Hanging weights={weights} y={y} at={at} l={l} twin={twin} />
          {balance !== null && !unknown && <Cord y={y} at={at} l={l} balance={balance} same={same} unit={twin ? ' V' : ''} />}
          {(balance === null || unknown) && (
            <Label x={(l.left + l.right) / 2} y={y - l.cord * 0.5} size={text * 1.4} tone="quiet">
              ?
            </Label>
          )}
        </g>
      ))}
      {!unknown && !empty && (
        <g>
          <rect x={l.right - text * 7.4} y={l.beams[1]! - l.cord - text * 2.85} width={text * 8.4} height={text * 1.6} rx={text * 0.4} className={same ? 'fill-ohm' : 'fill-bench-raised stroke-bench-line'} strokeWidth={2} />
          <text x={l.right - text * 3.2} y={l.beams[1]! - l.cord - text * 1.7} fontSize={text} textAnchor="middle" className={same ? 'fill-bench font-bold' : 'fill-chalk font-medium'}>
            {same ? '✓ They match' : 'They differ'}
          </text>
        </g>
      )}
    </>
  )
}

type Layout = typeof WIDE
interface PartProps {
  y: number
  at: (mark: number) => number
  l: Layout
}

function Bar({ y, at, l }: PartProps) {
  const over = l.text * 1.1
  return (
    <g aria-hidden="true">
      <rect x={l.left - over} y={y} width={l.right - l.left + over * 2} height={l.thick} rx={l.thick * 0.3} fill="url(#m-steel)" stroke="#89a2a4" strokeWidth={1.5} />
      {MARKS.map((mark) => (
        <path key={mark} d={`M${at(mark)} ${y + 2}v${l.thick * (mark % 3 ? 0.17 : 0.3)}`} className="stroke-chalk" strokeWidth={mark % 3 ? 1.4 : 2.4} />
      ))}
      {MARKS.filter((mark) => mark % 3 === 0).map((mark) => (
        <text key={mark} x={at(mark)} y={y + l.thick * 0.86} fontSize={l.text * 0.85} textAnchor="middle" className="fill-chalk font-mono">
          {mark}
        </text>
      ))}
    </g>
  )
}

/** The cord holding a beam, and the mark it has settled at. */
function Cord({ y, at, l, balance, same, unit }: PartProps & { balance: number; same: boolean; unit: string }) {
  const shown = useSmoothed(balance, useReducedMotion())
  const x = at(shown)
  const { text } = l
  const tag = `${near(balance)}${unit}`
  const width = tag.length * text * 0.66 + text * 0.9
  const centre = Math.min(Math.max(x, l.left), l.right)
  return (
    <g role="img" aria-label={`Balances at ${tag}`}>
      <path d={`M${x} ${y - l.cord + text * 0.4}V${y}`} stroke="#000" opacity={0.3} strokeWidth={text * 0.4} />
      <path d={`M${x} ${y - l.cord}V${y}`} stroke="#dca65c" strokeWidth={text * 0.22} />
      <circle cx={x} cy={y} r={text * 0.42} fill="url(#m-brass)" className="stroke-bench" strokeWidth={1.5} />
      <rect x={centre - width / 2} y={y - l.cord - text * 0.95} width={width} height={text * 1.6} rx={text * 0.4} className={same ? 'fill-ohm' : 'fill-volt'} />
      <text x={centre} y={y - l.cord + text * 0.22} fontSize={text * 1.05} textAnchor="middle" className="fill-bench font-mono font-semibold">
        {tag}
      </text>
    </g>
  )
}

/** Weights drawn as tall as they are heavy. Those at the same mark hang one below the other. */
function Hanging({ weights, y, at, l, twin }: PartProps & { weights: readonly { mark: number; weight: number; added: boolean }[]; twin: boolean }) {
  const used = new Map<number, number>()
  const { text } = l
  return weights.map(({ mark, weight, added }, i) => {
    const from = used.get(mark) ?? y + l.thick
    const height = Math.max(text * 1.5, weight * l.perUnit)
    const block = from + l.string * (from === y + l.thick ? 1 : 0.45)
    used.set(mark, block + height)
    const x = at(mark)
    const label = twin ? `${formatQuantity(ohmsOf(weight))} Ω` : String(weight)
    return (
      <g key={i} role="img" aria-label={`${added ? 'Added weight' : 'Weight'} ${label} at ${mark}${twin ? ' volts' : ''}`}>
        <path d={`M${x} ${from}V${block + 4}`} className="stroke-chalk-muted" strokeWidth={text * 0.13} />
        <rect x={x - l.block / 2} y={block} width={l.block} height={height} rx={text * 0.25} fill={added ? 'url(#m-steel)' : 'url(#m-brass)'} stroke={added ? '#89a2a4' : '#5d3a18'} strokeWidth={1.5} />
        <text x={x} y={block + height / 2 + text * 0.36} fontSize={text} textAnchor="middle" className={`font-mono font-bold ${added ? 'fill-white' : 'fill-[#2b1704]'}`}>
          {label}
        </text>
      </g>
    )
  })
}
