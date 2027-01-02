import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { type Graph, type Road, validateGraph } from '../../engine/graph-algorithms/graph'
import { dijkstra, type Run } from '../../engine/graph-algorithms/locking'
import { seededRandom } from '../../utils/random'

export const START = 'A'

/** Where a town is drawn, as a share of the map's width and height. */
export interface Place {
  x: number
  y: number
}

/** A road map with a place for every town. The van always starts at A. */
export interface RoadMap extends Graph {
  places: Readonly<Record<string, Place>>
  goal: string
}

export const roads = (list: string): Road[] =>
  list.split(' ').map((entry) => {
    const [, from, arrow, to, toll] = /^(\w)(-|>)(\w)=(-?\d+)$/.exec(entry)!
    return { from: from!, to: to!, toll: Number(toll), ...(arrow === '>' && { oneWay: true }) }
  })

const TRIANGLE = { A: { x: 0.14, y: 0.62 }, B: { x: 0.5, y: 0.2 }, C: { x: 0.86, y: 0.62 } }
const DIAMOND = { A: { x: 0.11, y: 0.5 }, B: { x: 0.5, y: 0.17 }, C: { x: 0.5, y: 0.83 }, D: { x: 0.89, y: 0.5 } }
const COUNTY = {
  A: { x: 0.09, y: 0.5 },
  B: { x: 0.32, y: 0.16 },
  C: { x: 0.28, y: 0.84 },
  D: { x: 0.5, y: 0.5 },
  E: { x: 0.7, y: 0.16 },
  F: { x: 0.72, y: 0.84 },
  G: { x: 0.9, y: 0.5 },
}

const draw = (places: RoadMap['places'], list: readonly Road[]): RoadMap => {
  const towns = Object.keys(places)
  return { towns, places, roads: list, goal: towns.at(-1)! }
}
export const triangle = (list: string) => draw(TRIANGLE, roads(list))
export const diamond = (list: string) => draw(DIAMOND, roads(list))

/** The map students work on. The route with the fewest roads costs 19, always taking the cheapest road costs 20, and the cheapest route costs 13. */
export const MAIN_MAP = draw(COUNTY, roads('A-B=7 A-C=2 A-D=9 B-D=1 C-D=3 B-E=3 D-E=6 C-F=2 D-F=8 D-G=10 E-G=4 F-G=10'))

/** One road pays the driver. The method locks B at 2, but going round through C costs 5 − 4 = 1. */
export const payingMap = (toll: number): RoadMap => ({
  ...draw({ A: { x: 0.14, y: 0.38 }, C: { x: 0.5, y: 0.8 }, B: { x: 0.86, y: 0.38 } }, [
    { from: 'A', to: 'B', toll: 2, oneWay: true },
    { from: 'A', to: 'C', toll: 5, oneWay: true },
    { from: 'C', to: 'B', toll, oneWay: true },
  ]),
  towns: ['A', 'B', 'C'],
  goal: 'B',
})

export const withToll = <M extends Graph>(map: M, a: string, b: string, toll: number): M => ({
  ...map,
  roads: map.roads.map((road) => ((road.from === a && road.to === b) || (road.from === b && road.to === a) ? { ...road, toll } : road)),
})
export const withoutRoad = <M extends Graph>(map: M, a: string, b: string): M => ({
  ...map,
  roads: map.roads.filter(({ from, to }) => !((from === a && to === b) || (from === b && to === a))),
})

const LAYOUTS = {
  3: { places: TRIANGLE, pairs: ['AB', 'BC', 'AC'] },
  4: { places: DIAMOND, pairs: ['AB', 'AC', 'BC', 'BD', 'CD'] },
  7: { places: COUNTY, pairs: ['AB', 'AC', 'AD', 'BD', 'CD', 'BE', 'DE', 'CF', 'DF', 'DG', 'EG', 'FG'] },
} as const
export type Size = keyof typeof LAYOUTS

/** The same seed always gives the same map. Every town can be reached. */
export function generateMap(seed: number, size: Size): RoadMap {
  const random = seededRandom(seed * 10 + size)
  const { places, pairs } = LAYOUTS[size]
  const list = pairs.map((pair): Road => ({ from: pair[0]!, to: pair[1]!, toll: 1 + Math.floor(random() * 12) }))
  let map = draw(places, list)
  // Take a few roads away, as long as nobody is cut off.
  for (const { from, to } of list) {
    if (random() > 0.18) continue
    const fewer = withoutRoad(map, from, to)
    if (Object.keys(bellmanFord(fewer, START).costs).length === map.towns.length) map = fewer
  }
  return map
}

/** Known tricky maps, smallest first. */
export const boundaryMaps = (): RoadMap[] => [
  triangle('A-B=1 B-C=1 A-C=10'),
  triangle('A-B=10 B-C=1 A-C=1'),
  diamond('A-B=3 A-C=4 B-D=5 C-D=1'),
  diamond('A-B=4 A-C=3 B-C=1 B-D=1 C-D=6'),
]

const SEEDS = { 3: 40, 4: 80, 7: 80 } as const

/** Every map a rule is tried on, smallest first, so the first failure is the easiest to follow. */
export const testMaps = (): RoadMap[] => [
  ...boundaryMaps(),
  ...([3, 4, 7] as const).flatMap((size) => Array.from({ length: SEEDS[size] }, (_, seed) => generateMap(seed, size))),
]

/** The lab's engine, in the shape every subject shares. */
export const roadEngine = {
  validate: (map: RoadMap) => validateGraph(map, START),
  run: (map: RoadMap): { steps: Run[]; truth: ReturnType<typeof bellmanFord> } => ({ steps: dijkstra(map, START), truth: bellmanFord(map, START) }),
  generate: (seed: number) => generateMap(seed, 7),
  boundaryCases: boundaryMaps,
}
