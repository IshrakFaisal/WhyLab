import { type ConceptId, CONCEPTS, conceptOf, nounOf } from '../../concepts/concepts'
import { evaluate } from '../../engine/expression-parser/evaluate'
import { parseFormula } from '../../engine/expression-parser/parse'
import { knowsLawOf } from '../../utils/progress'

/** A lesson ends in three steps: the puzzle answered, the law written down, then its name and the way onwards. */
export type EndingStep = 'solved' | 'write' | 'found'

export function endingTitle(step: EndingStep, concept: ConceptId): string {
  return { solved: 'The mystery, solved', write: `Write your ${nounOf(concept)} down`, found: `You found ${conceptOf(concept).law}` }[step]
}

/** The next puzzle on the map. After the last one, the first whose law is still unknown, if any. */
export function nextAfter(concept: ConceptId): ConceptId | null {
  const next = CONCEPTS[CONCEPTS.findIndex(({ id }) => id === concept) + 1]
  return (next ?? CONCEPTS.find(({ id }) => id !== concept && !knowsLawOf(id)))?.id ?? null
}

export const OPERATORS = [
  { sign: '+', code: '+', name: 'plus' },
  { sign: '−', code: '-', name: 'minus' },
  { sign: '×', code: '*', name: 'times' },
  { sign: '÷', code: '/', name: 'divided by' },
] as const
export type Sign = (typeof OPERATORS)[number]['sign']

/** One measurement the finished law has to agree with. */
export interface Case {
  values: Readonly<Record<string, number>>
  /** The conditions in words, such as "3 A and 4 Ω". */
  given: string
  result: number
}

/** What the student has built so far: quantities, with an operator between each pair. */
export interface Draft {
  quantities: readonly (string | null)[]
  signs: readonly (Sign | null)[]
}

export const emptyDraft = (size: number): Draft => ({ quantities: Array<null>(size).fill(null), signs: Array<null>(size - 1).fill(null) })

const firstGap = <T>(slots: readonly (T | null)[], value: T) => {
  const gap = slots.indexOf(null)
  return slots.map((slot, i) => (i === gap ? value : slot))
}
export const addQuantity = (draft: Draft, symbol: string): Draft =>
  draft.quantities.includes(symbol) ? draft : { ...draft, quantities: firstGap(draft.quantities, symbol) }
export const addSign = (draft: Draft, sign: Sign): Draft => ({ ...draft, signs: firstGap(draft.signs, sign) })

export const isComplete = ({ quantities, signs }: Draft) => ![...quantities, ...signs].includes(null)

/** The first measurement a finished draft gets wrong, or null when it agrees with them all. */
export function firstMiss(draft: Draft, cases: readonly Case[]): { at: Case; gives: number | null } | null {
  const code = (sign: Sign | null) => OPERATORS.find((o) => o.sign === sign)?.code ?? ''
  const source = draft.quantities.map((symbol, i) => (i ? `${code(draft.signs[i - 1]!)} ${symbol}` : symbol)).join(' ')
  const parsed = parseFormula(source, draft.quantities.filter((symbol) => symbol !== null))
  for (const at of cases) {
    const answer = parsed.ok ? evaluate(parsed.node, at.values) : null
    const gives = answer?.ok ? answer.value : null
    if (gives === null || Math.abs(gives - at.result) > 1e-6) return { at, gives }
  }
  return null
}
