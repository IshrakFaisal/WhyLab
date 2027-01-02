import { type ConceptId, CONCEPTS, numberOf } from '../../concepts/concepts'
import { linkTo } from '../../hooks/useRoute'
import { knowsLawOf } from '../../utils/progress'

export type StopState = 'found' | 'here' | 'ahead'

const LOOK: Record<StopState, string> = {
  found: 'border-[#5d3a18] bg-linear-to-b from-[#f7d99a] via-[#dca65c] to-[#a96f35] text-bench',
  here: 'border-bench bg-volt text-bench ring-3 ring-volt/45',
  ahead: 'border-bench-line bg-bench-raised text-chalk',
}

/** A puzzle's number on a brass terminal. Brass once its law is found. */
export function Stop({ concept, state, className = 'size-10 text-lg' }: { concept: ConceptId; state: StopState; className?: string }) {
  return <span className={`grid shrink-0 place-items-center rounded-full border-2 font-extrabold tabular-nums ${LOOK[state]} ${className}`}>{numberOf(concept)}</span>
}

/** The map in one line. The wire reaches the next puzzle when this one is found. */
export function Trail({ at, next }: { at: ConceptId; next: ConceptId | null }) {
  const found = (id: ConceptId) => id === at || knowsLawOf(id)
  return (
    <nav aria-label="Puzzles" className="rounded-xl bg-bench px-2 py-3">
      <ol className="flex items-center">
        {CONCEPTS.map(({ id, title }, index) => {
          const live = index > 0 && found(CONCEPTS[index - 1]!.id)
          const state = found(id) ? 'found' : id === next ? 'here' : 'ahead'
          return (
            <li key={id} className={`flex items-center ${index ? 'grow' : ''}`}>
              {index > 0 && (
                <span className="h-1 grow bg-bench-line">
                  {live && <span className={`block h-full origin-left bg-volt ${CONCEPTS[index - 1]!.id === at ? 'animate-reach motion-reduce:animate-none' : ''}`} />}
                </span>
              )}
              <a
                href={linkTo(id, 'lesson')}
                aria-current={id === at ? 'page' : undefined}
                aria-label={`Puzzle ${index + 1}: ${title}${found(id) ? ', found' : ''}`}
                className="on-bench -mx-1 grid size-11 place-items-center rounded-full"
              >
                <Stop concept={id} state={state} className="size-8 text-base" />
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
