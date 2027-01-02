import { bestTable, fewestCoins, firstWaste, largestFirst, MAX_AMOUNT, nests, smallestFirst, type Till, validateChange } from '../../engine/change/change'
import { seededRandom } from '../../utils/random'

/** The opening puzzle: 4 + 1 + 1 against 3 + 3. */
export const PUZZLE: Till = [1, 3, 4]
export const PUZZLE_AMOUNT = 6

export const MACHINES = { A: [1, 4, 9], B: [1, 5, 8], C: [1, 3, 6] } as const satisfies Record<string, Till>
export type MachineId = keyof typeof MACHINES
export const MACHINE_IDS = Object.keys(MACHINES) as MachineId[]
/** Every machine is tried on each amount up to this one. */
export const TRIED = 24

/** Real coins, in the smallest unit of each. */
export const EVERYDAY: Till = [1, 2, 5, 10]
/** British coins from a penny to a half-crown, in pence, before 1971. */
export const OLD_BRITISH: Till = [1, 3, 6, 12, 24, 30]

export interface Change {
  till: Till
  amount: number
}

const between = (random: () => number, low: number, high: number) => low + Math.floor(random() * (high - low + 1))

/** A till with a 1 and two or three other coins. */
export function generateChange(seed: number): Change {
  const random = seededRandom(seed)
  const coins = new Set([1])
  const size = between(random, 3, 4)
  while (coins.size < size) coins.add(between(random, 2, 20))
  return { till: [...coins].sort((a, b) => a - b), amount: between(random, 1, 60) }
}

export const changeEngine = {
  validate: ({ till, amount }: Change) => validateChange(till, amount),
  /** The trusted answer. */
  run: ({ till, amount }: Change) => fewestCoins(till, amount),
  generate: generateChange,
  boundaryCases: (): Change[] => [
    { till: PUZZLE, amount: PUZZLE_AMOUNT },
    { till: [1, 4, 9], amount: 12 },
    { till: [1, 5, 8], amount: 10 },
    { till: OLD_BRITISH, amount: 48 },
    { till: [2, 5], amount: 3 },
    { till: [1], amount: 0 },
  ],
}

export type Method = 'largest' | 'smallest'
export type Scope = 'any' | 'double' | 'nested'
export interface Rule {
  method: Method
  scope: Scope
}

export const PAY: Record<Method, typeof largestFirst> = { largest: largestFirst, smallest: smallestFirst }
const covers: Record<Scope, (till: Till) => boolean> = {
  any: () => true,
  double: (till) => till.every((coin, i) => i === 0 || coin >= 2 * till[i - 1]!),
  nested: nests,
}

const LARGEST_COIN = 15
const LARGEST_AMOUNT = 40

/** Every till with a 1 and two larger coins, up to 15. */
const TEST_TILLS: readonly Till[] = Array.from({ length: LARGEST_COIN + 1 }, (_, a) => a).flatMap((a) =>
  a < 2 ? [] : Array.from({ length: LARGEST_COIN - a }, (_, i): Till => [1, a, a + 1 + i]),
)
const TESTS = TEST_TILLS.map((till) => ({ till, best: bestTable(till, LARGEST_AMOUNT) }))

export const testsOf = (scope: Scope) => TESTS.filter(({ till }) => covers[scope](till)).length * LARGEST_AMOUNT

export interface Failure extends Change {
  /** What the rule pays, and the fewest coins that do the same. */
  paid: readonly number[]
  best: readonly number[]
  passed: number
}

/** Tries a rule on every test, smallest amount first, and returns the first one it gets wrong. */
export function findFailure({ method, scope }: Rule): Failure | null {
  const tests = TESTS.filter(({ till }) => covers[scope](till))
  let passed = 0
  for (let amount = 1; amount <= LARGEST_AMOUNT; amount += 1) {
    for (const { till, best } of tests) {
      const paid = PAY[method](till, amount).coins
      if (paid.length > best[amount]!.count) return { till, amount, paid, best: fewestCoins(till, amount)!, passed }
      passed += 1
    }
  }
  return null
}

/** Amounts a machine has been tried on, each with its coin count and the fewest possible. */
export const countsOf = (till: Till, max: number) => {
  const best = bestTable(till, Math.min(max, MAX_AMOUNT))
  return Array.from({ length: max }, (_, i) => ({ amount: i + 1, machine: largestFirst(till, i + 1).coins.length, fewest: best[i + 1]!.count }))
}

export const isSafe = (till: Till) => firstWaste(till) === null
