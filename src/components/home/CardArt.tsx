import type { ConceptId } from '../../concepts/concepts'
import { MAX_CELLS } from '../../simulations/ohms-law/bench'
import { CellStack } from '../bench/CellStack'
import { CoilGraphic } from '../bench/CoilGraphic'
import { type Point, stackTop } from '../bench/geometry'
import { Wire } from '../bench/Wire'
import { FEWEST, MAIN_STEPS } from '../../lessons/dijkstra/lesson'
import { routeTo } from '../../engine/graph-algorithms/locking'
import { MAIN_MAP } from '../../simulations/dijkstra/maps'

const BATTERY = { battery: { x: 70, bottom: 262, cellWidth: 60, cellHeight: 24 } }

interface Art {
  /** The student has solved it, so its circuit is switched on. */
  lit: boolean
}

/** The circuit each lesson opens with. It stays cold until the puzzle is solved. */
export function CardArt({ id, lit }: Art & { id: ConceptId }) {
  const Circuit = { 'ohms-law': TwoCoilsArt, kcl: ForkArt, kvl: LoopArt, thevenin: BoxesArt, norton: ShortArt, dijkstra: RoadsArt, momentum: CartsArt, 'newton-raphson': TangentArt, greedy: CoinsArt }[id]
  return (
    <svg viewBox="0 0 560 310" className="block size-full" aria-hidden="true">
      <Circuit lit={lit} />
      {!['thevenin', 'norton', 'dijkstra', 'momentum', 'newton-raphson', 'greedy'].includes(id) && <CellStack layout={BATTERY} cells={MAX_CELLS} />}
    </svg>
  )
}

const top = stackTop(BATTERY, MAX_CELLS)

function TwoCoilsArt({ lit }: Art) {
  const coil = { x: 190, radius: 24, perCm: 15 }
  return (
    <>
      <Wire width={6} points={path([70, 262], [70, 286], [150, 286], [150, 110], [190, 110])} />
      <Wire width={6} points={path([150, 210], [190, 210])} />
      <Wire width={6} voltage={12} points={path([235, 110], [530, 110])} />
      <Wire width={6} voltage={12} points={path([490, 210], [530, 210], [530, 36], [70, 36], [70, top])} />
      <CoilGraphic {...coil} y={110} woundLength={3} liveLength={3} glow={lit ? 1 : 0} />
      <CoilGraphic {...coil} y={210} woundLength={20} liveLength={20} glow={0} />
    </>
  )
}

function ForkArt({ lit }: Art) {
  const coil = { x: 250, radius: 24, perCm: 30, woundLength: 4, liveLength: 4 }
  return (
    <>
      <Wire width={6} points={path([70, 262], [70, 286], [150, 286], [150, 110], [250, 110])} />
      <Wire width={6} points={path([150, 210], [176, 210])} />
      <Blade x={176} y={210} closed={lit} />
      <Wire width={6} points={path([226, 210], [250, 210])} />
      <Wire width={6} voltage={12} points={path([370, 110], [530, 110])} />
      <Wire width={6} voltage={12} points={path([370, 210], [530, 210], [530, 36], [70, 36], [70, top])} />
      <CoilGraphic {...coil} y={110} glow={0.65} />
      <CoilGraphic {...coil} y={210} glow={lit ? 0.65 : 0} />
    </>
  )
}

function LoopArt({ lit }: Art) {
  return (
    <>
      <Wire width={6} voltage={12} points={path([70, top], [70, 36], [470, 36])} />
      <Wire width={6} points={path([520, 36], [536, 36], [536, 286], [70, 286], [70, 262])} />
      {[140, 250, 360].map((x) => (
        <CoilGraphic key={x} x={x} y={36} radius={20} perCm={20} woundLength={4} liveLength={4} glow={lit ? 0.4 : 0} />
      ))}
      <Blade x={470} y={36} down closed={lit} />
      <path d="M462 42V160H528V42" className="fill-none stroke-chalk-muted" strokeWidth={2} />
      <circle cx={495} cy={160} r={36} className="fill-bench-raised stroke-bench-line" strokeWidth={3} />
      <text x={495} y={172} textAnchor="middle" fontSize={34} className="fill-volt font-mono font-medium">
        {lit ? '0' : '?'}
      </text>
    </>
  )
}

function BoxesArt({ lit }: Art) {
  return [
    { y: 20, name: 'A' },
    { y: 166, name: 'B' },
  ].map(({ y, name }) => (
    <g key={name}>
      <Wire width={6} voltage={12} points={path([230, y + 26], [500, y + 26], [500, y + 98], [440, y + 98])} />
      <Wire width={6} points={path([230, y + 98], [320, y + 98])} />
      <CoilGraphic x={320} y={y + 98} radius={20} perCm={15} woundLength={8} liveLength={8} glow={lit ? 0.35 : 0} />
      <rect x={60} y={y} width={170} height={124} rx={10} fill="url(#m-steel)" stroke="#89a2a4" strokeWidth={3} />
      <text x={145} y={y + 83} textAnchor="middle" fontSize={60} className="fill-[#132a2e] font-extrabold">
        {name}
      </text>
    </g>
  ))
}

function ShortArt({ lit }: Art) {
  const battery = { battery: { x: 110, bottom: 226, cellWidth: 48, cellHeight: 11 } }
  // Plain wire holds both terminals at the same voltage.
  const terminal = lit ? 0 : 12
  return (
    <>
      <rect x={60} y={44} width={290} height={222} rx={10} fill="url(#m-case)" className="stroke-bench-line" strokeWidth={3} />
      <Wire width={6} voltage={12} points={path([110, stackTop(battery, 12)], [110, 80], [200, 80])} />
      <Wire width={6} voltage={terminal} points={path([200, 80], [350, 80])} />
      <Wire width={6} voltage={terminal} points={path([300, 80], [300, 110])} />
      <Wire width={6} points={path([300, 210], [300, 240])} />
      <Wire width={6} points={path([110, 226], [110, 240], [350, 240])} />
      <CoilGraphic x={160} y={80} radius={17} perCm={13} woundLength={6} liveLength={6} glow={lit ? 0.75 : 0} />
      <g transform="translate(300 106) rotate(90)">
        <CoilGraphic x={0} y={0} radius={17} perCm={9} woundLength={12} liveLength={12} glow={0} />
      </g>
      <CellStack layout={battery} cells={12} />
      <Wire width={6} voltage={terminal} points={path([350, 80], [410, 80])} />
      <Blade x={410} y={80} closed={lit} />
      <Wire width={6} points={path([460, 80], [500, 80], [500, 240], [350, 240])} />
      {[80, 240].map((y) => (
        <circle key={y} cx={350} cy={y} r={8} fill="url(#m-brass)" className="stroke-bench" strokeWidth={2} />
      ))}
    </>
  )
}

/** The lesson's own map. The cheapest route lights up once it has been found. */
function RoadsArt({ lit }: Art) {
  const at = (town: string) => ({ x: 24 + MAIN_MAP.places[town]!.x * 512, y: 8 + MAIN_MAP.places[town]!.y * 276 })
  const route = lit ? routeTo(MAIN_STEPS.at(-1)!, MAIN_MAP.goal) : FEWEST.slice(0, 1)
  const line = (a: string, b: string) => `M${at(a).x} ${at(a).y}L${at(b).x} ${at(b).y}`
  const goal = at(MAIN_MAP.goal)
  return (
    <>
      {route.slice(1).map((town, i) => (
        <path key={town} d={line(route[i]!, town)} className="stroke-volt" strokeWidth={17} strokeLinecap="round" />
      ))}
      {MAIN_MAP.roads.map(({ from, to, toll }) => (
        <g key={from + to}>
          <path d={line(from, to)} stroke="#07171a" strokeWidth={10} strokeLinecap="round" />
          <path d={line(from, to)} className="stroke-wire" strokeWidth={1.6} strokeDasharray="8 7" />
          <text x={(at(from).x + at(to).x) / 2} y={(at(from).y + at(to).y) / 2 + 7} textAnchor="middle" fontSize={21} className="fill-chalk stroke-bench font-mono font-semibold" strokeWidth={7} paintOrder="stroke">
            {toll}
          </text>
        </g>
      ))}
      {MAIN_MAP.towns.map((town) => (
        <g key={town} transform={`translate(${at(town).x} ${at(town).y})`}>
          <circle r={20} fill="url(#m-brass)" stroke="#07171a" strokeWidth={2} />
          <text y={8} textAnchor="middle" fontSize={22} className="fill-bench font-extrabold">
            {town}
          </text>
        </g>
      ))}
      <path d={`M${goal.x + 14} ${goal.y - 14}V${goal.y - 50}`} className="stroke-chalk" strokeWidth={3.5} strokeLinecap="round" />
      <path d={`M${goal.x + 12} ${goal.y - 50}h-26l7 8 -7 8h26Z`} className="fill-ember" />
    </>
  )
}

/** The opening crash: waiting to happen, or after it with putty. */
function CartsArt({ lit }: Art) {
  const carts = lit
    ? [
        { x: 268, fill: 'url(#m-brass)' },
        { x: 394, fill: 'url(#m-round-tube)' },
      ]
    : [
        { x: 120, fill: 'url(#m-brass)' },
        { x: 410, fill: 'url(#m-round-tube)' },
      ]
  return (
    <>
      <rect x={16} y={226} width={528} height={20} rx={5} fill="url(#m-steel)" stroke="#07171a" strokeWidth={2} />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${40 + i * 48} 246v${i % 2 ? 8 : 14}`} className="stroke-chalk-muted" strokeWidth={2} />
      ))}
      <ellipse cx={carts[0]!.x + 62} cy={190} rx={16} ry={lit ? 20 : 15} fill="#a8b9a0" stroke="#07171a" strokeWidth={2} />
      {carts.map(({ x, fill }) => (
        <g key={x}>
          <rect x={x - 38} y={124} width={76} height={44} rx={5} fill="url(#m-steel)" stroke="#07171a" strokeWidth={2} />
          <path d={`M${x - 54} 206v-32q0 -9 9 -9h90q9 0 9 9v32l-11 13h-86Z`} fill={fill} stroke="#07171a" strokeWidth={2} />
        </g>
      ))}
      {lit ? (
        <path d="M288 86h72m-20 -17l20 17l-20 17" className="fill-none stroke-amp" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <>
          <path d="M62 86h116m-20 -17l20 17l-20 17" className="fill-none stroke-amp" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          <text x={410} y={104} textAnchor="middle" fontSize={56} className="fill-volt font-extrabold">
            ?
          </text>
        </>
      )}
    </>
  )
}

/** The lesson's own curve, with its first line. Once solved, the second line is there too. */
function TangentArt({ lit }: Art) {
  const at = (x: number, y = x * x - 2) => ({ x: 20 + (x - 0.45) * 265, y: 224 - y * 46 })
  const line = (from: number, to: number) => `M${at(from).x} ${at(from).y}L${at(to).x} ${at(to, 0).y}`
  const curve = Array.from({ length: 41 }, (_, i) => 0.5 + i * 0.0475).map((x, i) => `${i ? 'L' : 'M'}${at(x).x.toFixed(1)} ${at(x).y.toFixed(1)}`).join('')
  const guess = at(lit ? 17 / 12 : 1.5, 0)
  return (
    <>
      <rect x={16} y={224} width={528} height={11} fill="url(#m-steel)" stroke="#07171a" strokeWidth={2} />
      <path d={curve} className="fill-none" stroke="#07171a" strokeWidth={17} />
      <path d={curve} className="fill-none" stroke="#a96f35" strokeWidth={11} />
      <path d={curve} className="fill-none" stroke="#f0c987" strokeWidth={4} />
      <path d={`M${at(2).x} ${at(2).y}V224`} className="stroke-volt" strokeWidth={4} strokeDasharray="9 7" />
      <path d={line(2, 1.5)} className="stroke-ohm" strokeWidth={7} strokeLinecap="round" />
      {lit && <path d={line(1.5, 17 / 12)} className="stroke-ohm" strokeWidth={7} strokeLinecap="round" />}
      <circle cx={at(2).x} cy={at(2).y} r={9} className="fill-ohm stroke-bench" strokeWidth={2} />
      <circle cx={guess.x} cy={224} r={15} className="fill-amp" />
      <circle cx={guess.x} cy={224} r={11.5} fill="url(#m-brass)" stroke="#07171a" strokeWidth={2} />
      <text x={guess.x} y={286} textAnchor="middle" fontSize={34} className="fill-chalk font-mono font-semibold">
        {lit ? '1.41421356…' : '√2 = ?'}
      </text>
    </>
  )
}

/** Six to pay: the machine's three coins, and the two that do it once the puzzle is solved. */
function CoinsArt({ lit }: Art) {
  const metal: Record<number, string> = { 4: 'url(#m-brass)', 3: 'url(#m-silver)', 1: 'url(#m-copper)' }
  const unit = 76
  const tray = (coins: readonly number[], y: number) => {
    let at = 52
    return (
      <>
        <rect x={46} y={y} width={6 * unit + 12} height={62} rx={8} className="fill-[#07171a] stroke-bench-line" strokeWidth={2} />
        {coins.map((coin, i) => {
          const x = at
          at += coin * unit
          return (
            <g key={i}>
              <rect x={x + 1} y={y + 6} width={coin * unit - 2} height={50} rx={8} fill={metal[coin]} stroke="#07171a" strokeWidth={2} />
              <text x={x + (coin * unit) / 2} y={y + 42} textAnchor="middle" fontSize={32} className="fill-bench font-extrabold">
                {coin}
              </text>
            </g>
          )
        })}
      </>
    )
  }
  return (
    <>
      {[4, 3, 1].map((coin, i) => (
        <g key={coin} transform={`translate(${130 + i * 150} 66)`}>
          <circle r={48} fill={metal[coin]} stroke="#07171a" strokeWidth={2} />
          <circle r={39} fill="none" stroke="#07171a" strokeOpacity={0.4} strokeWidth={2} strokeDasharray="2 4" />
          <text y={17} textAnchor="middle" fontSize={50} className="fill-bench font-extrabold">
            {coin}
          </text>
        </g>
      ))}
      {tray([4, 1, 1], 138)}
      {tray(lit ? [3, 3] : [], 220)}
      {!lit && (
        <text x={280} y={266} textAnchor="middle" fontSize={44} className="fill-volt font-extrabold">
          ?
        </text>
      )}
    </>
  )
}

const Blade = ({ x, y, down = false, closed }: { x: number; y: number; down?: boolean; closed: boolean }) => (
  <path d={`M${x} ${y}L${x + (closed ? 50 : 44)} ${y + (closed ? 0 : down ? 24 : -26)}`} stroke="#dca65c" strokeWidth={7} strokeLinecap="round" />
)

const path = (...points: [number, number][]): Point[] => points.map(([x, y]) => ({ x, y }))
