import { describe, expect, it } from 'vitest'
import { addTown, MAX_TOWNS, PAYING_COUNTY, removeRoad, removeTown, setRoad } from './edit'
import { MAIN_MAP, roadEngine } from './maps'
import { BALLS, hang, reachOf } from './strings'

describe('editing a map', () => {
  it('adds towns up to the limit, and takes a town’s roads away with it', () => {
    let map = MAIN_MAP
    for (let i = 0; i < 5; i += 1) map = addTown(map)
    expect(map.towns).toHaveLength(MAX_TOWNS)
    expect(Object.keys(map.places)).toEqual(expect.arrayContaining([...map.towns]))
    map = setRoad(map, 'C', 'I', 5, false)
    expect(removeTown(map).roads).toEqual(MAIN_MAP.roads)
    expect(removeTown(MAIN_MAP)).toBe(MAIN_MAP)
  })

  it('builds, changes and removes one road between two towns', () => {
    const built = setRoad(MAIN_MAP, 'A', 'G', 5, true)
    expect(roadEngine.run(built).truth.costs.G).toBe(5)
    expect(setRoad(built, 'G', 'A', 7, false).roads).toHaveLength(built.roads.length)
    expect(removeRoad(built, 'A', 'G').roads).toEqual(MAIN_MAP.roads)
    expect(setRoad(MAIN_MAP, 'A', 'A', 1, false)).toBe(MAIN_MAP)
  })

  it('has a paying map where the method locks D at 4 but the real price is 2', () => {
    const { steps, truth } = roadEngine.run(PAYING_COUNTY)
    expect(truth.negativeLoop).toBe(false)
    expect(steps.at(-1)!.tags.D!.cost).toBe(4)
    expect(truth.costs.D).toBe(2)
  })

  it('reports a two-way road that pays as a loop without end', () => {
    expect(roadEngine.run(setRoad(MAIN_MAP, 'A', 'B', -1, false)).truth.negativeLoop).toBe(true)
  })
})

describe('the net of strings', () => {
  const sizes = [10, 15, 20, 25, 30, 35, 40]
  const nets = sizes.flatMap((ab) => sizes.flatMap((ac) => sizes.map((bc) => ({ lift: 80, ab, ac, bc }))))

  it('never stretches a string, and holds every lifted ball by a tight one', () => {
    for (const net of nets) {
      for (const lift of [10, 35, 80]) {
        const { heights, strings } = hang({ ...net, lift })
        for (const { from, to, length } of strings) expect(Math.abs(heights[from] - heights[to])).toBeLessThanOrEqual(length)
        for (const ball of BALLS) {
          if (ball === 'A' || heights[ball] === 0) continue
          expect(strings.some(({ from, to, tight }) => tight && ((from === ball && heights[to] > heights[ball]) || (to === ball && heights[from] > heights[ball])))).toBe(true)
        }
      }
    }
  })

  it('lifts balls in order of distance', () => {
    for (const net of nets) {
      const reach = reachOf(net)
      const order = [...BALLS].sort((a, b) => reach[a] - reach[b])
      for (let lift = 10; lift <= 80; lift += 5) {
        const { heights } = hang({ ...net, lift })
        for (let i = 1; i < order.length; i += 1) expect(heights[order[i]!]).toBeLessThanOrEqual(heights[order[i - 1]!])
      }
    }
  })
})
