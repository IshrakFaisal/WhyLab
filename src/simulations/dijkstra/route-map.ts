import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { costOf, type Graph } from '../../engine/graph-algorithms/graph'
import { dijkstra } from '../../engine/graph-algorithms/locking'
import { cheapestNext, fewestRoads } from '../../engine/graph-algorithms/walks'
import type { SubjectAxis } from '../../engine/truth-map/subject'
import { computeTruthMap } from '../../engine/truth-map/truth-map'

/** What the second road of the detour pays back when roads may pay. */
export const REBATE = 4

/** A direct road from A to G, and a detour through B. With `paying`, the detour costs the same in total, but its second road pays the driver. */
export function detourGraph(direct: number, detour: number, paying = false): Graph {
  const first = paying ? detour + REBATE : detour / 2
  return {
    towns: ['A', 'B', 'G'],
    roads: [
      { from: 'A', to: 'G', toll: direct, oneWay: true },
      { from: 'A', to: 'B', toll: first, oneWay: true },
      { from: 'B', to: 'G', toll: detour - first, oneWay: true },
    ],
  }
}

export const CLAIMS = [
  { id: 'fewest', label: 'The route with the fewest roads is always the cheapest', cost: (graph: Graph) => costOf(graph, fewestRoads(graph, 'A', 'G')!)! },
  { id: 'cheapest-next', label: 'Taking the cheapest road at each town is always the cheapest', cost: (graph: Graph) => costOf(graph, cheapestNext(graph, 'A', 'G')!)! },
  { id: 'lowest-tag', label: 'Locking the lowest tag first always gives the cheapest price', cost: (graph: Graph) => dijkstra(graph, 'A').at(-1)!.tags.G!.cost },
] as const
export type ClaimId = (typeof CLAIMS)[number]['id']

export const claimedCost = (claim: ClaimId, direct: number, detour: number, paying: boolean) => CLAIMS.find(({ id }) => id === claim)!.cost(detourGraph(direct, detour, paying))
export const trueCost = (direct: number, detour: number, paying: boolean) => bellmanFord(detourGraph(direct, detour, paying), 'A').costs.G!

const axis = { min: 1, max: 20, unit: '', unitName: 'coins', ticks: [1, 5, 10, 15, 20], step: 0.5 }
export const DIRECT: SubjectAxis = { ...axis, name: 'Direct road', count: 152, start: 10 }
export const DETOUR: SubjectAxis = { ...axis, name: 'Two-road detour', count: 76, start: 2 }
/** Prices must match exactly. This only forgives rounding inside the computer. */
export const ROUNDING = 1e-9

export const routeMap = (claim: ClaimId, paying: boolean) =>
  computeTruthMap({
    x: DIRECT,
    y: DETOUR,
    tolerance: ROUNDING,
    claim: (x, y) => ({ ok: true, value: claimedCost(claim, x, y, paying) }),
    model: (x, y) => trueCost(x, y, paying),
  })
