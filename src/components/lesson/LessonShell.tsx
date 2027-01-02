import { type ReactNode, useEffect, useRef } from 'react'
import type { ConceptId } from '../../concepts/concepts'
import { type EndingStep, endingTitle } from '../../lessons/ending/ending'
import { STAGES } from '../../lessons/stages'
import { Button } from '../ui/Button'
import { LabLayout } from '../ui/LabLayout'

interface Steps {
  at: number
  last: number
  /** Names the step each button leads to. */
  labels: readonly string[]
  onStep: (step: number) => void
}

interface Props {
  /** Read out as the page's title. Must not give the law away. */
  question: string
  title: string
  /** The steps of this kind of lesson. */
  stages?: readonly string[]
  stage: number
  furthest: number
  /** Set once every job is done. Each step of the ending has its own title. */
  ending?: { concept: ConceptId; step: EndingStep }
  /** The student has done what this stage asks. */
  ready: boolean
  next: string
  onGo: (stage: number) => void
  /** Smaller steps within a stage, such as the links of an explanation. */
  steps?: Steps
  bench: ReactNode
  children: ReactNode
}

/** The frame every lesson shares: bench, progress, title and the way onwards. */
export function LessonShell({ question, title, stages = STAGES, stage, furthest, ending, ready, next, onGo, steps, bench, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // Each new stage starts at the top, with focus on its title so keyboard users know where they are.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [stage, ending?.step])

  return (
    <LabLayout bench={bench}>
      <h1 className="sr-only">Lesson: {question}</h1>
      <Progress stages={stages} stage={stage} furthest={furthest} onGo={onGo} />
      <div
        key={`${stage}-${ending?.step}`}
        className="mt-3 flex grow animate-enter flex-col gap-4 text-[17px] leading-relaxed motion-reduce:animate-none"
      >
        <h2 ref={heading} tabIndex={-1} className="text-[2.125rem] leading-[1.08] font-extrabold tracking-tight text-balance outline-none">
          {ending ? endingTitle(ending.step, ending.concept) : title}
        </h2>
        {children}
        {stage < stages.length - 1 && <Footer ready={ready} next={next} onNext={() => onGo(stage + 1)} steps={steps} />}
      </div>
    </LabLayout>
  )
}

/** Where to go next. Always in the same place, so students never hunt for it. */
export const FooterBar = ({ children }: { children: ReactNode }) => (
  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-page py-3 lg:sticky lg:bottom-0 lg:-mx-7 lg:-mb-6 lg:rounded-bl-2xl lg:px-7">{children}</div>
)

function Footer({ ready, next, onNext, steps }: { ready: boolean; next: string; onNext: () => void; steps?: Steps }) {
  return (
    <FooterBar>
      {steps && steps.at < steps.last ? (
        <Button onClick={() => steps.onStep(steps.at + 1)}>{steps.labels[steps.at]}</Button>
      ) : (
        <Button disabled={!ready} onClick={onNext}>
          {next}
        </Button>
      )}
      {steps && steps.at > 0 && (
        <Button variant="quiet" onClick={() => steps.onStep(steps.at - 1)}>
          Back
        </Button>
      )}
      {!ready && (
        <button
          type="button"
          className="min-h-11 px-1 text-[15px] text-muted underline underline-offset-4 hover:text-ink"
          onClick={onNext}
        >
          Skip this step
        </button>
      )}
    </FooterBar>
  )
}

/** The lesson drawn as a wire with a terminal for each step. It fills in as the student gets further. */
function Progress({ stages, stage, furthest, onGo }: Pick<Props, 'stage' | 'furthest' | 'onGo'> & { stages: readonly string[] }) {
  return (
    <nav aria-label="Lesson steps">
      <ol className="flex">
        {stages.map((name, index) => {
          const reached = index <= furthest
          return (
            <li key={name} className={index ? 'grow' : ''}>
              <button
                type="button"
                disabled={!reached}
                aria-current={index === stage ? 'step' : undefined}
                aria-label={`Step ${index + 1}: ${name}`}
                onClick={() => onGo(index)}
                className="group flex h-11 w-full min-w-6 items-center justify-end"
              >
                {index > 0 && <span className={`h-1 grow transition-colors duration-500 ${reached ? 'bg-petrol' : 'bg-line'}`} />}
                <span
                  className={`shrink-0 rounded-full border-3 transition-[width,height,background-color] duration-300 ease-settle motion-reduce:transition-none ${
                    index === stage
                      ? 'size-6 border-petrol bg-volt'
                      : reached
                        ? 'size-4 border-petrol bg-petrol group-hover:bg-volt'
                        : 'size-4 border-line bg-page'
                  }`}
                />
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-sm font-bold text-petrol">
        {stage + 1} of {stages.length}: {stages[stage]}
      </p>
    </nav>
  )
}
