import { CONCEPTS, numberOf } from '../../concepts/concepts'
import { linkTo, type Page, type Route } from '../../hooks/useRoute'

const LINKS: { page: Page; label: string }[] = [
  { page: 'lesson', label: 'Lesson' },
  { page: 'second-way', label: 'Second way' },
  { page: 'lab', label: 'Free lab' },
  { page: 'truth-map', label: 'Truth Map' },
]

export function Header({ route }: { route: Route }) {
  return (
    <header className="on-bench z-10 flex min-h-14 flex-wrap items-center justify-between gap-x-3 border-b border-bench-line bg-bench px-4 text-chalk md:px-6 lg:sticky lg:top-0">
      {/* A button, not a # link, because the address after # chooses the page. */}
      <button
        type="button"
        onClick={() => document.querySelector('main')?.focus()}
        className="absolute top-1.5 left-2 z-20 min-h-11 rounded-md bg-chalk px-4 font-semibold text-bench not-focus:sr-only"
      >
        Skip to content
      </button>
      <a href="#/" className="py-2 text-xl font-extrabold tracking-tight">
        <span className="text-volt">Why</span>Lab
      </a>
      {route && (
        <p className="text-[15px] text-chalk-muted sm:mr-auto">
          Puzzle <span className="font-semibold text-chalk tabular-nums">{numberOf(route.concept)}</span> of {CONCEPTS.length}
        </p>
      )}
      {route && (
        <nav aria-label="Main" className="flex h-11 w-full justify-between sm:h-14 sm:w-auto">
          {LINKS.map(({ page, label }) => (
            <a
              key={page}
              href={linkTo(route.concept, page)}
              aria-current={page === route.page ? 'page' : undefined}
              className="flex items-center border-b-3 border-transparent px-2 text-[15px] font-medium text-chalk-muted transition-colors hover:text-chalk aria-[current=page]:border-volt aria-[current=page]:text-chalk md:px-4"
            >
              {label}
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
