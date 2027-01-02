import type { ConceptId } from '../concepts/concepts'

type Part = 'lesson' | 'second-way'

const key = (concept: ConceptId, part: Part) => `whylab.${concept}${part === 'lesson' ? '' : `.${part}`}.finished`

/** Whether this browser has finished a lesson. Storage can be blocked, so failures count as "no". */
export function hasFinished(concept: ConceptId, part: Part = 'lesson'): boolean {
  try {
    return localStorage.getItem(key(concept, part)) !== null
  } catch {
    return false
  }
}

/** A law is named only once the student has found it, by either way. */
export const knowsLawOf = (concept: ConceptId) => hasFinished(concept) || hasFinished(concept, 'second-way')

export function saveFinished(concept: ConceptId, part: Part = 'lesson') {
  try {
    localStorage.setItem(key(concept, part), new Date().toISOString())
  } catch {
    // The lesson still works; it just won't be remembered.
  }
}
