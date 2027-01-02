import { crossings, nearest, runFrom, type Start } from './curves'

/** One curve on the bench, and how many lines have been followed from the start. */
export interface BenchState extends Start {
  rounds: number
  /** The student asked for a line that never comes down. */
  stuck: boolean
}

export const benchAt = ({ spec, start }: Start): BenchState => ({ spec, start, rounds: 0, stuck: false })

export const followed = (bench: BenchState): BenchState => {
  const { guesses, outcome } = runFrom(bench)
  if (bench.rounds < guesses.length - 1) return { ...bench, rounds: bench.rounds + 1, stuck: false }
  return outcome === 'flat' ? { ...bench, stuck: true } : bench
}
export const backed = (bench: BenchState): BenchState => ({ ...bench, rounds: Math.max(0, bench.rounds - 1), stuck: false })
/** Follows every line there is, up to a limit. */
export const allFollowed = (bench: BenchState, limit = Infinity): BenchState => {
  const { guesses, outcome } = runFrom(bench)
  return { ...bench, rounds: Math.min(limit, guesses.length - 1), stuck: outcome === 'flat' }
}

export const guessOf = (bench: BenchState) => runFrom(bench).guesses[bench.rounds]!

/** Near enough to a crossing that the eye can't tell them apart. */
const BY_EYE = 0.005
export const atCrossing = (bench: BenchState): number | null => {
  const places = crossings(bench.spec)
  if (!places.length) return null
  const place = nearest(places, guessOf(bench))
  return Math.abs(place - guessOf(bench)) < BY_EYE ? place : null
}

/** How far each guess is from the crossing the run ends at, or the nearest one if it never settles. */
export function gapsOf(bench: BenchState): number[] {
  const { guesses } = runFrom(bench)
  const shown = guesses.slice(0, bench.rounds + 1)
  const place = nearest(crossings(bench.spec), guesses.at(-1)!)
  return shown.map((guess) => Math.abs(guess - place))
}
