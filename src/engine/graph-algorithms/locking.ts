import { type Graph, roadsFrom } from './graph'

/** The cheapest way into a town found so far. */
export interface Tag {
  cost: number
  /** The town it was reached from. Null at the start. */
  via: string | null
  /** Roads used, and the toll of the last one. */
  roads: number
  lastToll: number
}

/** What happened when a newly locked town offered a neighbour a price. */
export interface Offer {
  to: string
  toll: number
  price: number
  before: number | null
  outcome: 'new' | 'lower' | 'kept' | 'broke'
}

export interface Run {
  tags: Readonly<Record<string, Tag>>
  /** Towns whose price is taken as settled, in the order they were locked. */
  locked: readonly string[]
  /** How many times a town was locked, counting repeats. */
  locks: number
  /** The town locked last, and its offers. */
  last: { town: string; offers: readonly Offer[] } | null
}

export const startRun = (start: string): Run => ({
  tags: { [start]: { cost: 0, via: null, roads: 0, lastToll: 0 } },
  locked: [],
  locks: 0,
  last: null,
})

/** Towns with a tag that could be locked next. */
export const waiting = ({ tags, locked }: Run): string[] => Object.keys(tags).filter((town) => !locked.includes(town))

export const isDone = (run: Run) => waiting(run).length === 0

/** The waiting towns whose tag is lowest. More than one when prices tie. */
export function lowest(run: Run): string[] {
  const open = waiting(run)
  const least = Math.min(...open.map((town) => run.tags[town]!.cost))
  return open.filter((town) => run.tags[town]!.cost === least)
}

interface Rules {
  /** Locks never break: a locked town ignores better offers. This is how Dijkstra's method works. */
  final?: boolean
  /** Keep the first price a town is offered, even when a lower one turns up. */
  keepFirst?: boolean
}

/** Locks a town and offers each neighbour its price plus the toll. */
export function lock(graph: Graph, run: Run, town: string, { final = false, keepFirst = false }: Rules = {}): Run {
  const here = run.tags[town]
  if (!here || run.locked.includes(town)) return run
  const tags = { ...run.tags }
  let locked = [...run.locked, town]
  const offers = roadsFrom(graph, town).map(({ to, toll }): Offer => {
    const price = here.cost + toll
    const before = tags[to]?.cost ?? null
    const better = before === null || (price < before && !keepFirst)
    const shut = locked.includes(to)
    if (!better || (shut && final)) return { to, toll, price, before, outcome: 'kept' }
    tags[to] = { cost: price, via: town, roads: here.roads + 1, lastToll: toll }
    if (shut) locked = locked.filter((name) => name !== to)
    return { to, toll, price, before, outcome: before === null ? 'new' : shut ? 'broke' : 'lower' }
  })
  return { tags, locked, locks: run.locks + 1, last: { town, offers } }
}

/** The route a town's tag stands for. */
export function routeTo({ tags }: Run, town: string): string[] {
  const route: string[] = []
  for (let at: string | null = town; at !== null && tags[at] && !route.includes(at); at = tags[at]!.via) route.unshift(at)
  return route
}

export type Pick = 'lowest-tag' | 'fewest-roads' | 'cheapest-road'

const SIZE: Record<Pick, (tag: Tag) => number> = {
  'lowest-tag': ({ cost }) => cost,
  'fewest-roads': ({ roads }) => roads,
  'cheapest-road': ({ lastToll }) => lastToll,
}

/** Follows a rule from start to finish, locking each town once. Returns the run after every lock. */
export function followRule(graph: Graph, start: string, pick: Pick, keepFirst = false): Run[] {
  const runs = [startRun(start)]
  for (;;) {
    const run = runs.at(-1)!
    const open = waiting(run).sort()
    if (!open.length) return runs
    const size = (town: string) => SIZE[pick](run.tags[town]!)
    runs.push(lock(graph, run, open.reduce((best, town) => (size(town) < size(best) ? town : best)), { final: true, keepFirst }))
  }
}

/** Dijkstra's algorithm, one step at a time: always lock the lowest tag. */
export const dijkstra = (graph: Graph, start: string): Run[] => followRule(graph, start, 'lowest-tag')
