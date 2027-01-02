import { describe, expect, it } from 'vitest'
import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import { allRoutes, costOf, type Graph, validateGraph } from '../../engine/graph-algorithms/graph'
import { dijkstra, isDone, lock, lowest, type Run, routeTo, startRun, waiting } from '../../engine/graph-algorithms/locking'
import { cheapestNext, fewestRoads } from '../../engine/graph-algorithms/walks'
import { generateMap, MAIN_MAP, payingMap, roadEngine, roads, START, testMaps, triangle } from './maps'
import { findFailure } from './rules'

const costs = (run: Run) => Object.fromEntries(Object.entries(run.tags).map(([town, { cost }]) => [town, cost]))
const last = (graph: Graph) => dijkstra(graph, START).at(-1)!

describe("Dijkstra's algorithm", () => {
  it('finds the detour that costs 2, where the direct road costs 10', () => {
    const map = triangle('A-C=10 A-B=1 B-C=1')
    expect(costs(last(map))).toEqual({ A: 0, B: 1, C: 2 })
    expect(routeTo(last(map), 'C')).toEqual(['A', 'B', 'C'])
    expect(costOf(map, fewestRoads(map, 'A', 'C')!)).toBe(10)
  })

  it('locks B at 2 when a road pays 4, although Bellman–Ford finds 1', () => {
    const map = payingMap(-4)
    expect(costs(last(map))).toEqual({ A: 0, B: 2, C: 5 })
    expect(bellmanFord(map, START)).toEqual({ costs: { A: 0, B: 1, C: 5 }, negativeLoop: false })
  })

  it('agrees with Bellman–Ford and with trying every route on every test map', () => {
    for (const map of testMaps()) {
      const run = last(map)
      expect(roadEngine.validate(map)).toEqual([])
      expect(costs(run)).toEqual(bellmanFord(map, START).costs)
      for (const town of map.towns) {
        expect(run.tags[town]!.cost).toBe(Math.min(...allRoutes(map, START, town).map((route) => costOf(map, route)!)))
        expect(costOf(map, routeTo(run, town))).toBe(run.tags[town]!.cost)
      }
    }
  })

  it('locks each town once, in order of price', () => {
    const run = last(MAIN_MAP)
    expect(run.locked).toEqual(['A', 'C', 'F', 'D', 'B', 'E', 'G'])
    expect(run.locked.map((town) => run.tags[town]!.cost)).toEqual([0, 2, 4, 5, 6, 9, 13])
    expect(run.locks).toBe(7)
  })

  it('leaves out towns no road reaches', () => {
    expect(costs(last({ towns: ['A', 'B', 'C'], roads: roads('A-B=3') }))).toEqual({ A: 0, B: 3 })
  })
})

describe('the reference method', () => {
  it('reports a loop that pays for ever', () => {
    expect(bellmanFord({ towns: ['A', 'B', 'C'], roads: roads('A>B=1 B>C=-3 C>B=1') }, 'A').negativeLoop).toBe(true)
    // A two-way road that pays can be driven back and forth.
    expect(bellmanFord({ towns: ['A', 'B'], roads: roads('A-B=-1') }, 'A').negativeLoop).toBe(true)
  })
})

describe('locking towns in any order', () => {
  it('breaks a lock when a cheaper way in turns up, and still ends with the right prices', () => {
    let run = lock(MAIN_MAP, startRun(START), 'A')
    run = lock(MAIN_MAP, run, 'D')
    run = lock(MAIN_MAP, run, 'C')
    expect(run.locked).toEqual(['A', 'C'])
    expect(run.last!.offers).toContainEqual({ to: 'D', toll: 3, price: 5, before: 9, outcome: 'broke' })
    while (!isDone(run)) run = lock(MAIN_MAP, run, waiting(run).at(-1)!)
    expect(costs(run)).toEqual(bellmanFord(MAIN_MAP, START).costs)
    expect(run.locks).toBeGreaterThan(7)
  })

  it('never breaks a lock when the lowest tag goes first', () => {
    for (const map of testMaps()) {
      let run = startRun(START)
      while (!isDone(run)) run = lock(map, run, lowest(run)[0]!)
      expect(run.locks).toBe(map.towns.length)
    }
  })

  it('ignores a town that has no tag or is already locked', () => {
    const run = lock(MAIN_MAP, startRun(START), 'A')
    expect(lock(MAIN_MAP, run, 'A')).toBe(run)
    expect(lock(MAIN_MAP, run, 'G')).toBe(run)
  })
})

describe('the main map', () => {
  it('has the routes the lesson talks about', () => {
    expect(allRoutes(MAIN_MAP, 'A', 'G')).toHaveLength(21)
    const cost = (route: string[] | null) => [route!.join(''), costOf(MAIN_MAP, route!)]
    expect(cost(fewestRoads(MAIN_MAP, 'A', 'G'))).toEqual(['ADG', 19])
    expect(cost(cheapestNext(MAIN_MAP, 'A', 'G'))).toEqual(['ACFDBEG', 20])
    expect(cost(routeTo(last(MAIN_MAP), 'G'))).toEqual(['ACDBEG', 13])
    expect(costOf(MAIN_MAP, ['A', 'G'])).toBeNull()
  })
})

describe('rules built from blocks', () => {
  it('accepts only locking the lowest tag and keeping the lower price', () => {
    for (const pick of ['lowest-tag', 'fewest-roads', 'cheapest-road'] as const) {
      for (const offers of ['lower', 'first'] as const) {
        const failure = findFailure({ pick, offers })
        if (pick === 'lowest-tag' && offers === 'lower') expect(failure).toBeNull()
        else expect(failure!.claimed).toBeGreaterThan(failure!.truth)
      }
    }
  })

  it('shows the smallest map that breaks each wrong rule', () => {
    expect(findFailure({ pick: 'lowest-tag', offers: 'first' })).toMatchObject({ town: 'C', claimed: 10, truth: 2, passed: 0 })
    expect(findFailure({ pick: 'fewest-roads', offers: 'lower' })).toMatchObject({ town: 'B', claimed: 10, truth: 2, passed: 1 })
    expect(findFailure({ pick: 'cheapest-road', offers: 'lower' })!.map.towns).toHaveLength(4)
  })
})

describe('map checks', () => {
  it('explains what is wrong with a map', () => {
    expect(validateGraph({ towns: ['A', 'A'], roads: [{ from: 'A', to: 'Z', toll: NaN }, { from: 'A', to: 'A', toll: 1 }] }, 'S')).toEqual([
      'Two towns share a name.',
      'There is no town S to start from.',
      'The road A–Z leads to a town that is not on the map.',
      'The road A–Z needs a toll.',
      'The road at A leads back to itself.',
    ])
  })
  it('gives the same map for the same seed', () => {
    expect(generateMap(3, 7)).toEqual(generateMap(3, 7))
    expect(generateMap(3, 7)).not.toEqual(generateMap(4, 7))
  })
  it('handles dead ends and missing roads', () => {
    expect(cheapestNext({ towns: ['A', 'B', 'C'], roads: roads('A-B=1 A-C=5') }, 'A', 'C')).toBeNull()
    expect(fewestRoads({ towns: ['A', 'B'], roads: [] }, 'A', 'B')).toBeNull()
  })
})
