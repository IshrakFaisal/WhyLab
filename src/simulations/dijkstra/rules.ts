import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { followRule, type Pick, type Run } from '../../engine/graph-algorithms/locking'
import { type RoadMap, START, testMaps } from './maps'

/** A claim built from blocks: which town to lock next, and what to do with a lower price. */
export interface Rule {
  pick: Pick
  offers: 'lower' | 'first'
}

export interface Failure {
  map: RoadMap
  run: Run
  /** The first town whose locked price is too high. */
  town: string
  claimed: number
  truth: number
  /** How many maps the rule got right before this one. */
  passed: number
}

/** The first map where the rule's prices differ from the trusted method's, or null if it fits them all. */
export function findFailure({ pick, offers }: Rule, maps: readonly RoadMap[] = testMaps()): Failure | null {
  for (const [passed, map] of maps.entries()) {
    const run = followRule(map, START, pick, offers === 'first').at(-1)!
    const { costs } = bellmanFord(map, START)
    const town = map.towns.find((name) => run.tags[name]?.cost !== costs[name])
    if (town) return { map, run, town, claimed: run.tags[town]!.cost, truth: costs[town]!, passed }
  }
  return null
}
