import { roadBetween } from '../../engine/graph-algorithms/graph'
import { MAIN_MAP, type Place, type RoadMap, withoutRoad } from './maps'

/** Where added towns go, clear of the seven that are always there. */
const SPARE: readonly (readonly [string, Place])[] = [
  ['H', { x: 0.92, y: 0.16 }],
  ['I', { x: 0.09, y: 0.86 }],
]
export const MAX_TOWNS = MAIN_MAP.towns.length + SPARE.length
export const TOLLS = { min: -5, max: 20 }

export function addTown(map: RoadMap): RoadMap {
  const spot = SPARE[map.towns.length - MAIN_MAP.towns.length]
  return spot ? { ...map, towns: [...map.towns, spot[0]], places: { ...map.places, [spot[0]]: spot[1] } } : map
}

/** Takes away the town added last, with its roads. */
export function removeTown(map: RoadMap): RoadMap {
  if (map.towns.length <= MAIN_MAP.towns.length) return map
  const gone = map.towns.at(-1)!
  return { ...map, towns: map.towns.slice(0, -1), roads: map.roads.filter(({ from, to }) => from !== gone && to !== gone) }
}

/** Builds a road, or changes the one already there. A one-way road runs from a to b. */
export function setRoad(map: RoadMap, a: string, b: string, toll: number, oneWay: boolean): RoadMap {
  if (a === b) return map
  const road = { from: a, to: b, toll, ...(oneWay && { oneWay }) }
  const there = roadBetween(map, a, b)
  return { ...map, roads: there ? map.roads.map((r) => (r === there ? road : r)) : [...map.roads, road] }
}

export const removeRoad = (map: RoadMap, a: string, b: string): RoadMap => withoutRoad(map, a, b)

/** The seven towns with one-way roads, one of which pays. The method locks D at 4, but the real price is 2. */
export const PAYING_COUNTY: RoadMap = {
  ...MAIN_MAP,
  roads: [
    { from: 'A', to: 'D', toll: 4, oneWay: true },
    { from: 'A', to: 'B', toll: 6, oneWay: true },
    { from: 'B', to: 'D', toll: -4, oneWay: true },
    { from: 'D', to: 'G', toll: 9, oneWay: true },
    { from: 'B', to: 'E', toll: 3, oneWay: true },
    { from: 'E', to: 'G', toll: 5, oneWay: true },
    { from: 'A', to: 'C', toll: 5, oneWay: true },
    { from: 'C', to: 'F', toll: 2, oneWay: true },
  ],
}
