import { type ConceptId, CONCEPTS, conceptOf, nounOf, numberOf } from '../../concepts/concepts'
import { linkTo } from '../../hooks/useRoute'
import { nextAfter } from '../../lessons/ending/ending'
import { FooterBar } from '../lesson/LessonShell'
import { Stop, Trail } from './Trail'

/** The law's place on the map. */
export function LawNumber({ concept }: { concept: ConceptId }) {
  return (
    <p className="flex items-center gap-3 font-bold">
      <Stop concept={concept} state="found" />
      {nounOf(concept) === 'law' ? 'Law' : 'Method'} {numberOf(concept)} of {CONCEPTS.length}
    </p>
  )
}

/** The map, moved on by one. */
export function NextOnMap({ concept }: { concept: ConceptId }) {
  const next = nextAfter(concept)
  return (
    <section className="space-y-3">
      <h3 className="text-xl font-semibold">{next ? `Next: ${conceptOf(next).title}` : 'You have solved every puzzle'}</h3>
      <Trail at={concept} next={next} />
      {next && <p>{conceptOf(next).puzzle}</p>}
    </section>
  )
}

/** Every ending leads to the next puzzle. */
export function OnwardsBar({ concept }: { concept: ConceptId }) {
  const next = nextAfter(concept)
  return (
    <FooterBar>
      {next && (
        <a href={linkTo(next, 'lesson')} className="flex min-h-11 items-center rounded-lg bg-petrol px-5 font-bold text-white shadow-[0_2px_0_#06262b] hover:bg-petrol-bright">
          Go to puzzle {numberOf(next)} <span aria-hidden="true">&nbsp;→</span>
        </a>
      )}
      <a
        href="#/"
        className={`flex min-h-11 items-center rounded-lg font-bold ${next ? 'border border-muted bg-white px-4 hover:border-petrol hover:text-petrol' : 'bg-petrol px-5 text-white shadow-[0_2px_0_#06262b] hover:bg-petrol-bright'}`}
      >
        See the map
      </a>
    </FooterBar>
  )
}
