import { type ReactNode, useState } from 'react'
import { FooterBar } from '../lesson/LessonShell'
import { Button } from '../ui/Button'
import { Note } from '../ui/Note'

interface Props<Piece extends string> {
  intro: ReactNode
  /** What each step says, in the order the steps are offered. */
  pieces: readonly { id: Piece; says: string }[]
  /** How many steps make one round. */
  round: number
  until: string
  /** Carries the finished round out on tests, and explains the first thing it gets wrong. Null if nothing is. */
  explain: (steps: readonly Piece[]) => ReactNode | null
  /** Said when the method passes every test. */
  passed: string
  onDone: () => void
}

/** The student puts the method's steps in order, and it is carried out on tests exactly as written. */
export function WriteSteps<Piece extends string>({ intro, pieces, round, until, explain, passed, onDone }: Props<Piece>) {
  const [steps, setSteps] = useState<readonly Piece[]>([])
  const complete = steps.length === round
  const trouble = complete ? explain(steps) : null
  const saysOf = (piece: Piece) => pieces.find(({ id }) => id === piece)!.says
  const right = complete && !trouble
  return (
    <>
      <p>{intro} Tap a step to add it. Tap it in the round to take it out.</p>

      <ol aria-label="Your method" className={`plate space-y-2 transition-shadow duration-500 ${right ? 'shadow-[0_0_0_3px_var(--color-ohm)]' : ''}`}>
        {Array.from({ length: round }, (_, i) => {
          const step = steps[i]
          return (
            <li key={i} className="flex items-center gap-3">
              <span aria-hidden="true" className="w-4 shrink-0 text-center text-lg font-extrabold text-volt">
                {i + 1}
              </span>
              {step ? (
                <button type="button" disabled={right} aria-label={`Take out step ${i + 1}: ${saysOf(step)}`} onClick={() => setSteps(steps.filter((s) => s !== step))} className="min-h-12 grow rounded-lg bg-bench-raised px-3 py-2 text-left leading-snug font-semibold text-chalk">
                  <span className="inline-block animate-pop motion-reduce:animate-none">{saysOf(step)}</span>
                </button>
              ) : (
                <span className="min-h-12 grow rounded-lg border-2 border-dashed border-bench-line">
                  <span className="sr-only">Step {i + 1}, empty</span>
                </span>
              )}
            </li>
          )
        })}
        <li className="list-none pt-1 pl-7 text-[15px] text-muted">{until}</li>
      </ol>

      <div role="group" aria-label="Steps" className="grid gap-2">
        {pieces.filter(({ id }) => !steps.includes(id)).map(({ id, says }) => (
          <button
            key={id}
            type="button"
            disabled={complete}
            onClick={() => setSteps([...steps, id])}
            className="min-h-11 rounded-lg border border-muted bg-white px-3 py-2 text-left text-[15px] leading-snug font-semibold shadow-[0_2px_0_#4b6268] transition-[transform,border-color] hover:border-petrol active:translate-y-0.5 disabled:border-dashed disabled:border-line disabled:bg-transparent disabled:text-muted disabled:shadow-none motion-reduce:transform-none"
          >
            {says}
          </button>
        ))}
      </div>

      <Note>
        {right && (
          <p>
            <strong>That’s it.</strong> {passed} This method has a name.
          </p>
        )}
        {trouble && (
          <p>
            <strong>Not yet.</strong> {trouble} Take out a step and try another.
          </p>
        )}
      </Note>
      <FooterBar>
        <Button disabled={!right} onClick={onDone}>
          See its name
        </Button>
        {!right && (
          <button type="button" className="min-h-11 px-1 text-[15px] text-muted underline underline-offset-4 hover:text-ink" onClick={onDone}>
            Skip this step
          </button>
        )}
      </FooterBar>
    </>
  )
}
