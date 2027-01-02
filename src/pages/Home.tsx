import { Filament } from '../components/home/Filament'
import { PuzzleMap } from '../components/home/PuzzleMap'
import { CONCEPTS, numberOf } from '../concepts/concepts'
import { linkTo } from '../hooks/useRoute'
import { knowsLawOf } from '../utils/progress'

/** Opens with the puzzles, not the laws. A law is named only once the student has found it. */
export function Home() {
  const found = CONCEPTS.filter(({ id }) => knowsLawOf(id)).length
  const next = CONCEPTS.find(({ id }) => !knowsLawOf(id))?.id ?? null
  return (
    <main tabIndex={-1} className="on-bench bench-surface min-h-[calc(100dvh-3.5rem)] overflow-x-clip text-chalk outline-none">
      <div className="mx-auto max-w-7xl px-4 pb-16 md:px-8">
        <div className="grid items-center gap-x-10 gap-y-5 pt-4 pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-8 lg:pb-14">
          <div className="lg:order-last">
            <Filament />
          </div>
          <div className="relative">
            <h1 className="text-[2.5rem] leading-[1.04] font-extrabold tracking-tight text-balance md:text-5xl xl:text-[3.5rem]">
              Every formula began as a puzzle someone couldn’t leave alone.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-chalk-muted">
              Experiment until you can explain it, then see the law you have found. Every puzzle has a second way in, so if one picture doesn’t click, try the other.
            </p>
            {next && (
              <a
                href={linkTo(next, 'lesson')}
                className="mt-7 inline-flex min-h-13 items-center rounded-lg bg-volt px-6 text-lg font-bold text-bench shadow-[0_3px_0_#8a5c05] transition-[background-color,transform] hover:bg-[#ffcf66] active:translate-y-0.5 motion-reduce:transform-none"
              >
                {found ? `Carry on with puzzle ${numberOf(next)}` : 'Start with puzzle 1'}
              </a>
            )}
          </div>
        </div>

        <div className="relative mx-auto max-w-5xl">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Eight puzzles, from basic to advanced</h2>
          <p className="mt-2 mb-14 text-lg text-chalk-muted">{found === CONCEPTS.length ? 'You have found them all.' : found ? `You have found ${found}. The wire is live as far as you have got.` : 'The first five build on each other, but you can start anywhere.'}</p>
          <PuzzleMap next={next} />
        </div>
      </div>
    </main>
  )
}
