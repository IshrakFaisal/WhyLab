/** Coin values, from small to large. */
export type Till = readonly number[]

export interface Payment {
  coins: readonly number[]
  /** What could not be paid, because no coin fits any more. */
  left: number
}

/** Largest amount the table of best answers is built for. */
export const MAX_AMOUNT = 1000

/** Readable problems with a till and an amount. Empty when both can be used. */
export function validateChange(till: Till, amount: number): string[] {
  const problems: string[] = []
  if (!till.length) problems.push('The till needs at least one coin.')
  if (till.some((coin) => !Number.isInteger(coin) || coin < 1)) problems.push('Every coin must be a whole number, 1 or more.')
  if (till.some((coin, i) => i > 0 && coin <= till[i - 1]!)) problems.push('List each coin once, from small to large.')
  if (!Number.isInteger(amount) || amount < 0 || amount > MAX_AMOUNT) problems.push(`The amount must be a whole number from 0 to ${MAX_AMOUNT}.`)
  return problems
}

/** Takes one kind of coin as often as it fits, then the next kind. */
function inOrder(order: readonly number[], amount: number): Payment {
  const coins: number[] = []
  let left = amount
  for (const coin of order) {
    while (coin <= left) {
      coins.push(coin)
      left -= coin
    }
  }
  return { coins, left }
}

export const largestFirst = (till: Till, amount: number) => inOrder([...till].reverse(), amount)
export const smallestFirst = (till: Till, amount: number) => inOrder(till, amount)

/** The coin to pay first in a best payment of each amount, and how many coins that payment has. */
export interface Best {
  count: number
  first: number
}

/**
 * The trusted method. Builds the best answer for every amount from the best answers for smaller ones, so it
 * never has to guess. Null where the coins can't make the amount. Of equally good payments it starts with the larger coin.
 */
export function bestTable(till: Till, max: number): readonly (Best | null)[] {
  const table: (Best | null)[] = [{ count: 0, first: 0 }]
  for (let amount = 1; amount <= max; amount += 1) {
    let best: Best | null = null
    for (const coin of till) {
      const rest = coin <= amount ? table[amount - coin] : null
      if (rest && rest.count + 1 <= (best?.count ?? Infinity)) best = { count: rest.count + 1, first: coin }
    }
    table.push(best)
  }
  return table
}

/** One payment with the fewest coins, or null if the coins can't make the amount. */
export function fewestCoins(till: Till, amount: number): readonly number[] | null {
  const table = bestTable(till, amount)
  if (!table[amount]) return null
  const coins: number[] = []
  for (let left = amount; left > 0; left -= table[left]!.first) coins.push(table[left]!.first)
  return coins.sort((a, b) => b - a)
}

/**
 * The smallest amount where taking the largest coin first wastes a coin, or null if there is none.
 * Needs a 1 coin. Kozen and Zaks proved that if it ever fails, it first fails below the two largest coins added
 * together, so looking that far settles the matter for every amount.
 */
export function firstWaste(till: Till): number | null {
  const max = (till.at(-1) ?? 0) + (till.at(-2) ?? 0)
  const table = bestTable(till, max)
  for (let amount = 1; amount <= max; amount += 1) {
    if (largestFirst(till, amount).coins.length > table[amount]!.count) return amount
  }
  return null
}

/** Each coin is a whole number of the coin below it. */
export const nests = (till: Till) => till.every((coin, i) => i === 0 || coin % till[i - 1]! === 0)

export interface Trade {
  coin: number
  /** How many of it go in, and the one coin that comes out. */
  count: number
  into: number
}

/** Swaps small coins for one larger coin of the same value. Null when no swap is left. Small coins go first. */
export function nextTrade(till: Till, pile: readonly number[]): Trade | null {
  for (let i = 1; i < till.length; i += 1) {
    const coin = till[i - 1]!
    const into = till[i]!
    const count = into / coin
    if (Number.isInteger(count) && pile.filter((c) => c === coin).length >= count) return { coin, count, into }
  }
  return null
}

export function tradeUp(pile: readonly number[], { coin, count, into }: Trade): readonly number[] {
  let taken = 0
  const rest = pile.filter((c) => c !== coin || (taken += 1) > count)
  return [...rest, into].sort((a, b) => b - a)
}
