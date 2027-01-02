import { useMemo, useSyncExternalStore } from 'react'
import { type ConceptId, CONCEPTS } from '../concepts/concepts'

export type Page = 'lesson' | 'second-way' | 'lab' | 'truth-map'
export type Route = { concept: ConceptId; page: Page } | null

const PAGES: readonly string[] = ['lesson', 'second-way', 'lab', 'truth-map'] satisfies Page[]
const isPage = (name: string): name is Page => PAGES.includes(name)

/** Reads addresses such as #/kcl, #/kcl/second-way, #/kcl/lab and #/kcl/truth-map. Anything else is the home page. */
export function parseRoute(hash: string): Route {
  const [, id, page = 'lesson', ...rest] = hash.replace(/^#/, '').split('/')
  const concept = CONCEPTS.find((c) => c.id === id)
  if (!concept || rest.length > 0 || !isPage(page)) return null
  return { concept: concept.id, page }
}

export const linkTo = (concept: ConceptId, page: Page) => `#/${concept}${page === 'lesson' ? '' : `/${page}`}`

/** The page is kept in the address after #, so the back button works without a server. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(
    (notify) => {
      window.addEventListener('hashchange', notify)
      return () => window.removeEventListener('hashchange', notify)
    },
    () => window.location.hash,
  )
  return useMemo(() => parseRoute(hash), [hash])
}
