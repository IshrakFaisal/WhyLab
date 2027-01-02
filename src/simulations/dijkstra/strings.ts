import { bellmanFord } from '../../engine/graph-algorithms/bellman-ford'
import type { Graph } from '../../engine/graph-algorithms/graph'

/** Strings tied between balls, in cm, and how high the hand holds ball A above the table. */
export type Strings = { lift: number; ab: number; ac: number; bc: number }

/** Two strings never change, so four sliders are enough. */
export const BD = 20
export const CD = 15
export const BALLS = ['A', 'B', 'C', 'D'] as const
export type Ball = (typeof BALLS)[number]

const knots = ({ ab, ac, bc }: Strings): Graph => ({
  towns: BALLS,
  roads: [
    { from: 'A', to: 'B', toll: ab },
    { from: 'A', to: 'C', toll: ac },
    { from: 'B', to: 'C', toll: bc },
    { from: 'B', to: 'D', toll: BD },
    { from: 'C', to: 'D', toll: CD },
  ],
})

/**
 * How far each ball can hang below the hand. A ball drops until some chain of strings from the hand pulls
 * tight, and the shortest chain is the first to do so.
 */
export const reachOf = (strings: Strings) => bellmanFord(knots(strings), 'A').costs as Record<Ball, number>

/** Each ball's height above the table. Those the strings cannot lift yet lie at 0. */
export function hang(strings: Strings): { heights: Record<Ball, number>; strings: { from: Ball; to: Ball; length: number; tight: boolean }[] } {
  const reach = reachOf(strings)
  const heights = Object.fromEntries(BALLS.map((ball) => [ball, Math.max(0, strings.lift - reach[ball])])) as Record<Ball, number>
  return {
    heights,
    strings: knots(strings).roads.map(({ from, to, toll }) => ({
      from: from as Ball,
      to: to as Ball,
      length: toll,
      tight: Math.abs(heights[from as Ball] - heights[to as Ball]) === toll,
    })),
  }
}
