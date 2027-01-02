/** Three heaps of spice, and a bag too small for them all. */
export const HEAPS = ['A', 'B', 'C'] as const
export type Heap = (typeof HEAPS)[number]
/** How much there is of each, in kg. */
export const WEIGHTS: Record<Heap, number> = { A: 2, B: 3, C: 5 }

/** The bag's size in kg, and what each heap is worth per kg. */
export interface Bag extends Record<string, number> {
  bag: number
  a: number
  b: number
  c: number
}

export const priceOf = (bag: Bag, heap: Heap) => bag[heap.toLowerCase()]!

/** How many kg of each heap go in when the heaps are tipped in, one after another, until the bag is full. */
export function fill(bag: Bag, order: readonly Heap[]): { heap: Heap; kg: number }[] {
  let room = bag.bag
  return order.map((heap) => {
    const kg = Math.min(room, WEIGHTS[heap])
    room -= kg
    return { heap, kg }
  })
}

export const orderBy = (size: (heap: Heap) => number): Heap[] => [...HEAPS].sort((one, two) => size(two) - size(one))
export const worth = (bag: Bag, order: readonly Heap[]) => fill(bag, order).reduce((sum, { heap, kg }) => sum + kg * priceOf(bag, heap), 0)
export const dearestFirst = (bag: Bag) => orderBy((heap) => priceOf(bag, heap))

/** The most the bag can be worth. */
export const mostWorth = (bag: Bag) => worth(bag, dearestFirst(bag))

export interface Bar {
  kg: number
  price: number
}
/** Solid bars, which go in whole or not at all. Here the dearest first can lose. */
export const BARS: readonly Bar[] = [
  { kg: 4, price: 5 },
  { kg: 3, price: 4 },
  { kg: 3, price: 4 },
]
export const BAR_BAG = 6

const value = (bars: readonly Bar[]) => bars.reduce((sum, { kg, price }) => sum + kg * price, 0)
export function dearestBars(bars: readonly Bar[], size: number): number {
  let room = size
  const taken = [...bars].sort((a, b) => b.price - a.price).filter(({ kg }) => kg <= room && ((room -= kg), true))
  return value(taken)
}
/** Tries every choice of bars. */
export function bestBars(bars: readonly Bar[], size: number): number {
  const choices = bars.reduce<Bar[][]>((sets, bar) => sets.flatMap((set) => [set, [...set, bar]]), [[]])
  return Math.max(...choices.filter((set) => set.reduce((sum, { kg }) => sum + kg, 0) <= size).map(value))
}
