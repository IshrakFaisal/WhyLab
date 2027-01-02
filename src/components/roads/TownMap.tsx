import { type KeyboardEvent, type ReactNode, useEffect, useState } from 'react'
import type { Road } from '../../engine/graph-algorithms/graph'
import type { Offer, Run } from '../../engine/graph-algorithms/locking'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { type RoadMap, START } from '../../simulations/dijkstra/maps'
import { formatQuantity } from '../../utils/format'
import { Stage } from '../bench/Stage'

const WIDE = { width: 1000, height: 740, town: 34, text: 25, road: 17 }
const TALL = { width: 400, height: 430, town: 19, text: 15, road: 10 }
/** Time the van takes for one road. */
const DRIVE_MS = 450

export const roadName = ({ from, to }: Pick<Road, 'from' | 'to'>) => `${from}–${to}`

export interface TownMapProps {
  map: RoadMap
  label: string
  /** Price tags, by town. Dashed while they may still drop, solid once locked. */
  tags?: Readonly<Record<string, number>>
  locked?: readonly string[]
  /** The town locked last, and what it offered its neighbours. */
  last?: Run['last']
  /** A route to light up. The van drives along it. */
  route?: readonly string[]
  /** A town whose tag is wrong. */
  wrong?: string
  /** A town to point out. */
  next?: string
  /** Roads whose toll is not known yet. */
  hidden?: (road: Road) => boolean
  onTown?: (town: string) => void
  /** What tapping a town does, such as "Lock B". Leave out for towns that do nothing. */
  townAction?: (town: string) => string | undefined
  onRoad?: (road: Road) => void
  selected?: string
  caption?: ReactNode
  /** Room for controls under the map, in rem. */
  below?: number
  children?: ReactNode
}

/** A road map laid on the bench. Towns are brass terminals, and every road carries its toll. */
export function TownMap({ map, label, tags = {}, locked = [], last, route = [], wrong, next, hidden, onTown, townAction, onRoad, selected, caption, below = 0, children }: TownMapProps) {
  const tall = useMediaQuery('(max-width: 767px)')
  const l = tall ? TALL : WIDE
  const at = (town: string) => {
    const { x, y } = map.places[town]!
    return { x: x * l.width, y: y * l.height }
  }
  const lit = (a: string, b: string) => route.some((town, i) => i > 0 && ((route[i - 1] === a && town === b) || (route[i - 1] === b && town === a)))
  const offered = (a: string, b: string) => last?.offers.find(({ to }) => (last.town === a && to === b) || (last.town === b && to === a))

  return (
    <div className="on-bench">
      <Stage
        layout={{ width: l.width, height: l.height, strip: { x: 0, y: 0, width: l.width, height: 0 }, topWire: 0, rightWire: l.width }}
        label={label}
        below={below}
        caption={caption}
      >
        <Country width={l.width} height={l.height} />
        {map.roads.map((road) => (
          <RoadLine key={roadName(road)} road={road} from={at(road.from)} to={at(road.to)} l={l} lit={lit(road.from, road.to)} offer={offered(road.from, road.to)} />
        ))}
        {map.roads.map((road) => (
          <Toll
            key={roadName(road)}
            road={road}
            from={at(road.from)}
            to={at(road.to)}
            l={l}
            hidden={hidden?.(road) ?? false}
            selected={selected === roadName(road)}
            onSelect={onRoad && (() => onRoad(road))}
          />
        ))}
        {map.towns.map((town) => (
          <Town
            key={town}
            name={town}
            {...at(town)}
            l={l}
            goal={town === map.goal}
            tag={tags[town]}
            locked={locked.includes(town)}
            wrong={wrong === town}
            next={next === town}
            offer={last?.offers.find(({ to }) => to === town)}
            action={townAction?.(town)}
            onPress={onTown && (() => onTown(town))}
          />
        ))}
        {route.length > 0 && <Van route={route} at={at} l={l} />}
      </Stage>
      {children}
    </div>
  )
}

type Look = typeof WIDE
interface Spot {
  x: number
  y: number
}

/** Faint height lines, so the steel reads as land. Decoration only. */
function Country({ width, height }: { width: number; height: number }) {
  const hill = (x: number, y: number, size: number) =>
    [1, 0.72, 0.45, 0.2].map((part) => (
      <path
        key={`${x}-${part}`}
        transform={`translate(${x * width} ${y * height}) scale(${(size * width * part) / 100})`}
        d="M-92 -6C-88 -52 -40 -70 4 -62S88 -48 94 4 52 66 2 58 -96 42 -92 -6Z"
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-bench-line"
        strokeWidth={1.5}
        opacity={0.55}
      />
    ))
  return (
    <g aria-hidden="true">
      {hill(0.2, 0.5, 0.13)}
      {hill(0.56, 0.9, 0.17)}
      {hill(0.86, 0.14, 0.14)}
    </g>
  )
}

function RoadLine({ road, from, to, l, lit, offer }: { road: Road; from: Spot; to: Spot; l: Look; lit: boolean; offer?: Offer }) {
  const d = `M${from.x} ${from.y}L${to.x} ${to.y}`
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
  const arrow = l.road * 0.55
  return (
    <g aria-hidden="true">
      {(lit || offer) && <path d={d} className={offer && !lit ? 'stroke-volt/35' : 'stroke-volt'} strokeWidth={l.road * 1.7} strokeLinecap="round" />}
      <path d={d} stroke="#07171a" strokeWidth={l.road} strokeLinecap="round" />
      <path d={d} className={lit ? 'stroke-volt' : 'stroke-wire'} strokeWidth={l.road * 0.14} strokeDasharray={`${l.road * 0.8} ${l.road * 0.7}`} />
      {road.oneWay &&
        [0.26, 0.72].map((share) => (
          <path
            key={share}
            transform={`translate(${from.x + (to.x - from.x) * share} ${from.y + (to.y - from.y) * share}) rotate(${angle})`}
            d={`M${-arrow} ${-arrow}L${arrow} 0L${-arrow} ${arrow}`}
            className="fill-none stroke-chalk"
            strokeWidth={l.road * 0.24}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
    </g>
  )
}

const pressing = (act?: () => void) => (event: KeyboardEvent) => {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  act?.()
}

function Toll({ road, from, to, l, hidden, selected, onSelect }: { road: Road; from: Spot; to: Spot; l: Look; hidden: boolean; selected: boolean; onSelect?: () => void }) {
  const x = (from.x + to.x) / 2
  const y = (from.y + to.y) / 2
  const text = hidden ? '?' : formatQuantity(road.toll)
  const width = l.text * (text.length > 1 ? 1.75 : 1.35)
  const height = l.text * 1.35
  const reach = Math.max(l.text * 1, 25)
  const name = `Road ${road.from} to ${road.to}${road.oneWay ? ', one way' : ''}, toll ${hidden ? 'unknown' : text}`
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-part="road"
      role={onSelect ? 'button' : 'img'}
      aria-label={name}
      aria-pressed={onSelect ? selected : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={onSelect && pressing(onSelect)}
      className={onSelect ? 'cursor-pointer select-none' : undefined}
    >
      {onSelect && <circle r={reach} fill="transparent" />}
      <rect x={-width / 2} y={-height / 2} width={width} height={height} rx={l.text * 0.25} fill="url(#m-enamel)" className={selected ? 'stroke-volt' : 'stroke-[#07171a]'} strokeWidth={l.text * (selected ? 0.2 : 0.1)} />
      <text y={l.text * 0.34} textAnchor="middle" fontSize={l.text * 0.96} className="fill-ink font-mono font-semibold" aria-hidden="true">
        {text}
      </text>
      <circle className="focus-frame stroke-chalk" r={reach} fill="none" strokeWidth={3} />
    </g>
  )
}

interface TownProps extends Spot {
  name: string
  l: Look
  goal: boolean
  tag: number | undefined
  locked: boolean
  wrong: boolean
  next: boolean
  offer?: Offer
  action?: string
  onPress?: () => void
}

function Town({ name, x, y, l, goal, tag, locked, wrong, next, offer, action, onPress }: TownProps) {
  const r = l.town
  const live = action !== undefined && onPress !== undefined
  const state = [`Town ${name}`, tag !== undefined && `tag ${formatQuantity(tag)}`, locked && 'locked', wrong && 'wrong'].filter(Boolean).join(', ')
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-part="town"
      role={live ? 'button' : 'img'}
      aria-label={live ? `${action}. ${state}` : state}
      tabIndex={live ? 0 : undefined}
      onClick={live ? onPress : undefined}
      onKeyDown={live ? pressing(onPress) : undefined}
      className={live ? 'group cursor-pointer select-none' : undefined}
    >
      {(live || next) && <circle r={r * 1.42} className="fill-volt/15 stroke-volt transition-opacity group-hover:fill-volt/40" strokeWidth={r * 0.09} strokeDasharray={`${r * 0.3} ${r * 0.22}`} />}
      <circle r={r} fill="url(#m-brass)" className="stroke-[#07171a]" strokeWidth={r * 0.12} />
      <circle r={r * 0.74} className={locked ? 'fill-bench' : 'fill-[#f3dcae]'} />
      <text y={r * 0.36} textAnchor="middle" fontSize={r * 1.02} className={`font-extrabold ${locked ? 'fill-volt' : 'fill-bench'}`} aria-hidden="true">
        {name}
      </text>
      {goal && (
        <g transform={`translate(${r * 1.12} ${r * 0.1}) scale(${r / 34})`} aria-hidden="true">
          <path d="M0 20V-22" className="stroke-chalk" strokeWidth={4} strokeLinecap="round" />
          <path d="M2 -23H27L20 -14L27 -5H2Z" className="fill-ember" />
        </g>
      )}
      {tag !== undefined && <PriceTag key={`${tag}-${locked}`} price={tag} locked={locked} wrong={wrong} broke={offer?.outcome === 'broke'} y={-r * 1.36} size={l.text} />}
      <circle className="focus-frame stroke-chalk" r={Math.max(r * 1.42, 26)} fill="none" strokeWidth={3} />
    </g>
  )
}

/** Dashed while the price may drop. Solid, with a padlock, once it is locked. */
function PriceTag({ price, locked, wrong, broke, y, size }: { price: number; locked: boolean; wrong: boolean; broke: boolean; y: number; size: number }) {
  const text = formatQuantity(price)
  const width = size * (1.15 + text.length * 0.66 + (locked ? 0.95 : 0))
  const height = size * 1.5
  const solid = locked && !wrong
  return (
    <g transform={`translate(0 ${y})`} aria-hidden="true">
      <g className="origin-bottom animate-pop [transform-box:fill-box] motion-reduce:animate-none">
        <path d={`M0 0L${-size * 0.35} ${-size * 0.4}H${-width / 2}V${-height - size * 0.4}H${width / 2}V${-size * 0.4}H${size * 0.35}Z`} className={wrong || broke ? 'fill-ember stroke-ember' : solid ? 'fill-volt stroke-volt' : 'fill-bench stroke-volt'} strokeWidth={size * 0.1} strokeDasharray={solid || wrong || broke ? undefined : `${size * 0.28} ${size * 0.16}`} strokeLinejoin="round" />
        <text x={locked ? size * 0.45 : 0} y={-size * 0.8} textAnchor="middle" fontSize={size * 1.08} className={`font-mono font-bold ${solid ? 'fill-bench' : wrong || broke ? 'fill-white' : 'fill-volt'}`}>
          {text}
        </text>
        {locked && (
          <g transform={`translate(${-width / 2 + size * 0.72} ${-size * 1.12}) scale(${size / 24})`} className={wrong ? 'fill-white stroke-white' : 'fill-bench stroke-bench'}>
            <rect x={-8} y={-3} width={16} height={13} rx={2} stroke="none" />
            <path d="M-4.5 -3V-7a4.5 4.5 0 0 1 9 0V-3" fill="none" strokeWidth={2.8} />
          </g>
        )}
      </g>
    </g>
  )
}

/** Drives one road at a time. Going back a town, or starting a new route, works the same way. */
function Van({ route, at, l }: { route: readonly string[]; at: (town: string) => Spot; l: Look }) {
  const instant = useReducedMotion()
  const key = route.join('')
  const [drive, setDrive] = useState({ key, step: 0 })
  const end = route.length - 1
  const same = key.startsWith(drive.key) || drive.key.startsWith(key)
  const step = instant ? end : same ? Math.min(drive.step, route.length) : 0

  useEffect(() => {
    if (instant || (drive.key === key && drive.step === end)) return
    const timer = setTimeout(() => setDrive({ key, step: step < end ? step + 1 : end }), step === 0 && end > 1 ? 120 : drive.key === key ? DRIVE_MS : 0)
    return () => clearTimeout(timer)
  }, [key, end, step, drive, instant])

  const { x, y } = at(route[Math.min(step, end)] ?? START)
  const size = l.town / 34
  return (
    <g style={{ transform: `translate(${x}px, ${y + l.town * 1.12}px)` }} className="transition-transform duration-450 ease-in-out motion-reduce:transition-none" aria-hidden="true">
      <g transform={`scale(${size})`}>
        <ellipse cy={27} rx={32} ry={4} fill="#000" opacity={0.35} />
        <path d="M-30 -2a4 4 0 0 1 4 -4H6V22H-30Z" className="fill-chalk" />
        <path d="M6 2H19L29 12V22H6Z" className="fill-volt" />
        <path d="M11 6H17.5L23 12H11Z" className="fill-bench" />
        {[-17, 17].map((wheel) => (
          <g key={wheel}>
            <circle cx={wheel} cy={22} r={6.5} className="fill-[#07171a]" />
            <circle cx={wheel} cy={22} r={2.6} className="fill-wire" />
          </g>
        ))}
      </g>
    </g>
  )
}
