import { type Graph, roadsFrom } from './graph'

/** The route with the fewest roads, whatever it costs. */
export function fewestRoads(graph: Graph, start: string, goal: string): string[] | null {
  const routes = [[start]]
  const seen = new Set([start])
  for (const route of routes) {
    const here = route.at(-1)!
    if (here === goal) return route
    for (const { to } of roadsFrom(graph, here)) {
      if (seen.has(to)) continue
      seen.add(to)
      routes.push([...route, to])
    }
  }
  return null
}

/** Takes the cheapest road out of each town, never going back. Can run into a dead end. */
export function cheapestNext(graph: Graph, start: string, goal: string): string[] | null {
  const route = [start]
  while (route.at(-1) !== goal) {
    const ahead = roadsFrom(graph, route.at(-1)!).filter(({ to }) => !route.includes(to))
    if (!ahead.length) return null
    route.push(ahead.reduce((best, road) => (road.toll < best.toll ? road : best)).to)
  }
  return route
}
