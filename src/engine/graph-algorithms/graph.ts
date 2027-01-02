/** A road between two towns. Two-way unless marked, and its toll is paid each time it is used. */
export interface Road {
  from: string
  to: string
  toll: number
  oneWay?: boolean
}

export interface Graph {
  towns: readonly string[]
  roads: readonly Road[]
}

/** Every road out of a town, as seen by someone leaving it. */
export function roadsFrom({ roads }: Graph, town: string): { to: string; toll: number }[] {
  return roads.flatMap(({ from, to, toll, oneWay }) => (from === town ? [{ to, toll }] : to === town && !oneWay ? [{ to: from, toll }] : []))
}

export const roadBetween = ({ roads }: Graph, a: string, b: string): Road | undefined =>
  roads.find(({ from, to }) => (from === a && to === b) || (from === b && to === a))

/** Readable problems with a graph. Empty when it can be used. */
export function validateGraph(graph: Graph, start: string): string[] {
  const problems: string[] = []
  const known = new Set(graph.towns)
  if (known.size !== graph.towns.length) problems.push('Two towns share a name.')
  if (!known.has(start)) problems.push(`There is no town ${start} to start from.`)
  for (const { from, to, toll } of graph.roads) {
    if (!known.has(from) || !known.has(to)) problems.push(`The road ${from}–${to} leads to a town that is not on the map.`)
    if (from === to) problems.push(`The road at ${from} leads back to itself.`)
    if (!Number.isFinite(toll)) problems.push(`The road ${from}–${to} needs a toll.`)
  }
  return problems
}

/** What a route costs, or null if a road on it is missing. */
export function costOf(graph: Graph, route: readonly string[]): number | null {
  let cost = 0
  for (let i = 1; i < route.length; i += 1) {
    const tolls = roadsFrom(graph, route[i - 1]!).filter(({ to }) => to === route[i]).map(({ toll }) => toll)
    if (!tolls.length) return null
    cost += Math.min(...tolls)
  }
  return cost
}

/** Every route that visits no town twice. Only for small maps: the number of routes explodes. */
export function allRoutes(graph: Graph, start: string, goal: string): string[][] {
  const walk = (route: string[]): string[][] => {
    const here = route.at(-1)!
    if (here === goal) return [route]
    return roadsFrom(graph, here).filter(({ to }) => !route.includes(to)).flatMap(({ to }) => walk([...route, to]))
  }
  return walk([start])
}
