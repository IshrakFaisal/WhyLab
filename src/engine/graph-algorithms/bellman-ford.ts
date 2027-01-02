import type { Graph } from './graph'

export interface TrueCosts {
  /** Cheapest cost to each town that can be reached. */
  costs: Readonly<Record<string, number>>
  /** A loop that pays more than it costs can be driven for ever, so no cheapest cost exists. */
  negativeLoop: boolean
}

/** The trusted reference. It checks every road again and again, so it stays right even with negative tolls. */
export function bellmanFord({ towns, roads }: Graph, start: string): TrueCosts {
  const costs: Record<string, number> = { [start]: 0 }
  const oneWays = roads.flatMap((road) => (road.oneWay ? [road] : [road, { from: road.to, to: road.from, toll: road.toll }]))
  const sweep = () => {
    let changed = false
    for (const { from, to, toll } of oneWays) {
      const base = costs[from]
      if (base !== undefined && base + toll < (costs[to] ?? Infinity)) {
        costs[to] = base + toll
        changed = true
      }
    }
    return changed
  }
  // A cheapest route visits each town at most once, so this many sweeps are always enough without such a loop.
  for (let i = 1; i < towns.length; i += 1) if (!sweep()) return { costs, negativeLoop: false }
  return { costs, negativeLoop: sweep() }
}
