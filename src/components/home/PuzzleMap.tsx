import { Stop, type StopState } from '../ending/Trail'
import { CONCEPTS, type ConceptId, LEVELS, PLANNED } from '../../concepts/concepts'
import { linkTo } from '../../hooks/useRoute'
import { WAYS } from '../../lessons/second-way/ways'
import { hasFinished, knowsLawOf } from '../../utils/progress'
import { CardArt } from './CardArt'

/** Every puzzle in order, joined by one wire. The wire is live as far as the student has got. */
export function PuzzleMap({ next }: { next: ConceptId | null }) {
  return (
    <ol>
      {CONCEPTS.map(({ id, level }, index) => {
        const known = knowsLawOf(id)
        const before = CONCEPTS[index - 1]
        const right = index % 2 === 1
        return (
          <li key={id}>
            {before && <Link live={knowsLawOf(before.id)} toRight={right} />}
            <div className="relative">
              <Stop
                concept={id}
                state={known ? 'found' : id === next ? 'here' : 'ahead'}
                className={`absolute -top-7 z-10 size-14 -translate-x-1/2 text-2xl ${right ? 'left-3/4' : 'left-1/4'}`}
              />
              {level !== before?.level && (
                <div className={`mb-10 md:absolute md:top-1/2 md:mb-0 md:w-[31%] md:-translate-y-1/2 ${right ? 'mr-[40%] md:left-0 md:mr-0 md:text-right' : `ml-[40%] md:right-0 md:ml-0 ${before ? '' : 'max-md:pt-1'}`}`}>
                  <h3 className="text-2xl font-extrabold tracking-tight md:text-4xl">{level}</h3>
                  <p className="mt-1 text-chalk-muted md:text-lg">{LEVELS[level]}</p>
                </div>
              )}
              <Puzzle concept={id} state={known ? 'found' : id === next ? 'here' : 'ahead'} right={right} />
            </div>
          </li>
        )
      })}
      <li>
        <Link live={false} toRight={CONCEPTS.length % 2 === 1} planned />
        <div className="rounded-2xl border-2 border-dashed border-bench-line p-5 md:ml-auto md:w-[64%] md:p-6">
          <h3 className="text-xl font-extrabold">Planned</h3>
          <p className="mt-1 text-chalk-muted">{PLANNED.join(', ')}.</p>
        </div>
      </li>
    </ol>
  )
}

function Puzzle({ concept, state, right }: { concept: ConceptId; state: StopState; right: boolean }) {
  const index = CONCEPTS.findIndex(({ id }) => id === concept)
  const { title, puzzle, law } = CONCEPTS[index]!
  const border = { found: 'border-[#a96f35]', here: 'border-volt', ahead: 'border-bench-line' }[state]
  return (
    <div
      className={`overflow-hidden rounded-2xl border-2 bg-bench-raised shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)] transition-colors duration-200 hover:border-volt md:w-[64%] ${border} ${right ? 'md:ml-auto' : ''}`}
    >
      <a href={linkTo(concept, 'lesson')} className="group flex flex-col outline-offset-[-4px] sm:flex-row">
        <div className="bg-bench bg-[radial-gradient(90%_110%_at_50%_0%,#1b4750,#0c2327)] pt-5 sm:w-1/2 sm:shrink-0">
          <CardArt id={concept} lit={state === 'found'} />
        </div>
        <div className="flex grow flex-col p-5 sm:pt-9 md:px-6">
          <h4 className="text-2xl leading-tight font-extrabold tracking-tight">{title}</h4>
          <p className="mt-2 text-[17px] leading-relaxed text-chalk-muted">{puzzle}</p>
          <p className="mt-auto pt-4 font-bold text-volt">
            {state === 'found' && `Solved: ${law}. `}
            <span className="whitespace-nowrap">
              {state === 'found' ? 'Open it again' : `Start puzzle ${index + 1}`}{' '}
              <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transform-none">
                →
              </span>
            </span>
          </p>
        </div>
      </a>
      <a
        href={linkTo(concept, 'second-way')}
        className="group flex min-h-13 items-center justify-between gap-3 border-t border-bench-line bg-bench/60 px-5 py-2.5 leading-snug outline-offset-[-4px] hover:bg-bench md:px-6"
      >
        <span>
          <span className="text-chalk-muted">Second way:</span> <span className="font-semibold">{WAYS[concept].title}</span>
          {hasFinished(concept, 'second-way') && <span className="text-ohm"> ✓ done</span>}
        </span>
        <span aria-hidden="true" className="text-volt transition-transform group-hover:translate-x-1 motion-reduce:transform-none">
          →
        </span>
      </a>
    </div>
  )
}

/** The wire between two stops, crossing from one side to the other. */
function Link({ live, toRight, planned = false }: { live: boolean; toRight: boolean; planned?: boolean }) {
  const [from, to] = toRight ? [25, 75] : [75, 25]
  const d = planned ? `M${from} 0C${from} 60 50 40 50 100` : `M${from} 0C${from} 60 ${to} 40 ${to} 100`
  const line = { d, fill: 'none', vectorEffect: 'non-scaling-stroke' } as const
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="block h-24 w-full md:h-28" aria-hidden="true">
      {live && <path {...line} className="stroke-volt/20" strokeWidth={18} />}
      <path {...line} className={live ? 'stroke-volt' : 'stroke-wire'} strokeWidth={6} strokeDasharray={planned ? '10 10' : undefined} />
    </svg>
  )
}
