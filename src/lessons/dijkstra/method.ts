import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { roadsFrom } from '../../engine/graph-algorithms/graph'
import { type RoadMap, START, testMaps } from '../../simulations/dijkstra/maps'

/** Steps students can put in the method. Two of them are traps. */
export const PIECES = {
  lowest: 'Pick the waiting town with the lowest tag',
  nearest: 'Pick the waiting town the fewest roads from A',
  lock: 'Lock it',
  total: 'Offer each neighbour its tag plus the toll. A lower tag wins',
  toll: 'Offer each neighbour only the toll. A lower tag wins',
} as const
export type Piece = keyof typeof PIECES
export const ROUND = 3

export type Trouble =
  | { kind: 'no-town'; step: number }
  | { kind: 'never-locks' }
  | { kind: 'wrong'; map: RoadMap; town: string; claimed: number | null; truth: number }

/** Carries out the steps exactly as written, round after round, and reports what goes wrong first. */
function carryOut(steps: readonly Piece[], map: RoadMap): Record<string, { cost: number; roads: number }> {
  const tags: Record<string, { cost: number; roads: number }> = { [START]: { cost: 0, roads: 0 } }
  const locked = new Set<string>()
  for (let round = 0; round < map.towns.length; round += 1) {
    const waiting = Object.keys(tags).filter((town) => !locked.has(town)).sort()
    if (!waiting.length) break
    let here = ''
    for (const step of steps) {
      if (step === 'lock') locked.add(here)
      else if (step === 'lowest' || step === 'nearest') {
        const size = (town: string) => tags[town]![step === 'lowest' ? 'cost' : 'roads']
        here = waiting.reduce((best, town) => (size(town) < size(best) ? town : best))
      } else {
        for (const { to, toll } of roadsFrom(map, here)) {
          const price = step === 'total' ? tags[here]!.cost + toll : toll
          if (!locked.has(to) && price < (tags[to]?.cost ?? Infinity)) tags[to] = { cost: price, roads: tags[here]!.roads + 1 }
        }
      }
    }
  }
  return tags
}

/** The first thing wrong with a method, or null if it gets every test map right. */
export function troubleWith(steps: readonly Piece[]): Trouble | null {
  const picks = steps.findIndex((step) => step === 'lowest' || step === 'nearest')
  if (picks !== 0) return { kind: 'no-town', step: 1 }
  if (!steps.includes('lock')) return { kind: 'never-locks' }
  for (const map of testMaps()) {
    const tags = carryOut(steps, map)
    const { costs } = bellmanFord(map, START)
    const town = map.towns.find((name) => tags[name]?.cost !== costs[name])
    if (town) return { kind: 'wrong', map, town, claimed: tags[town]?.cost ?? null, truth: costs[town]! }
  }
  return null
}
