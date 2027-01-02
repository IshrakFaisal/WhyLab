import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { type Road, roadBetween } from '../../engine/graph-algorithms/graph'
import { dijkstra, type Run, routeTo } from '../../engine/graph-algorithms/locking'
import { generateMap, type RoadMap, START, withoutRoad } from '../../simulations/dijkstra/maps'

/** tag: work out one price. run: lock a new map in the right order. toll: the most a road can charge and keep its traffic. */
export type ChallengeKind = 'tag' | 'run' | 'toll'
export const CHALLENGES: readonly ChallengeKind[] = ['tag', 'run', 'toll']
export const MAX_TOLL = 30

export interface TagJob {
  kind: 'tag'
  map: RoadMap
  /** The run so far, and the town about to be locked. */
  run: Run
  next: string
  town: string
  answer: number
}
export interface RunJob {
  kind: 'run'
  map: RoadMap
}
export interface TollJob {
  kind: 'toll'
  map: RoadMap
  road: Road
  /** Cheapest cost that avoids the road. */
  rival: number
  answer: number
}
export type Challenge = TagJob | RunJob | TollJob

const firstFrom = <T>(seed: number, make: (at: number) => T | null): T => {
  for (let at = seed * 1000 + 500; ; at += 1) {
    const job = make(at)
    if (job) return job
  }
}

/** A tag that is about to drop, so both the old price and the new one matter. */
const tagJob = (at: number): TagJob | null => {
  const map = generateMap(at, 7)
  for (const [i, run] of dijkstra(map, START).entries()) {
    const offer = i > 2 ? run.last!.offers.find(({ outcome }) => outcome === 'lower') : undefined
    if (offer) return { kind: 'tag', map, run: dijkstra(map, START)[i - 1]!, next: run.last!.town, town: offer.to, answer: offer.price }
  }
  return null
}

const tollJob = (at: number): TollJob | null => {
  const map = generateMap(at, 7)
  const run = dijkstra(map, START).at(-1)!
  const route = routeTo(run, map.goal)
  const best = run.tags[map.goal]!.cost
  for (let i = route.length - 1; i > 0; i -= 1) {
    const road = roadBetween(map, route[i - 1]!, route[i]!)!
    const rival = bellmanFord(withoutRoad(map, road.from, road.to), START).costs[map.goal]
    if (rival === undefined) continue
    const spare = rival - best
    if (spare >= 2 && spare <= 9) return { kind: 'toll', map, road, rival, answer: road.toll + spare }
  }
  return null
}

/** The first map where the van's route is worth planning. */
const runJob = (at: number): RunJob | null => {
  const map = generateMap(at, 7)
  return routeTo(dijkstra(map, START).at(-1)!, map.goal).length > 3 ? { kind: 'run', map } : null
}

export const makeChallenge = (kind: ChallengeKind, seed: number): Challenge => firstFrom<Challenge>(seed, { tag: tagJob, run: runJob, toll: tollJob }[kind])
