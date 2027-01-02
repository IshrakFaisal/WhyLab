import { useState } from 'react'
import { type Piece, PIECES, ROUND, type Trouble, troubleWith } from '../../lessons/dijkstra/method'
import { FooterBar } from '../lesson/LessonShell'
import { roadName } from '../roads/TownMap'
import { Button } from '../ui/Button'
import { Note } from '../ui/Note'

const ORDER = ['lock', 'total', 'nearest', 'toll', 'lowest'] as const satisfies readonly Piece[]

/** The student puts the method's steps in order, and it is carried out on test maps exactly as written. */
export function WriteMethod({ onDone }: { onDone: () => void }) {
  const [steps, setSteps] = useState<readonly Piece[]>([])
  const complete = steps.length === ROUND
  const trouble = complete ? troubleWith(steps) : null
  const right = complete && !trouble
  return (
    <>
      <p>A starts with tag 0. Build the round that repeats from there. Tap a step to add it. Tap it in the round to take it out.</p>

      <ol aria-label="Your method" className={`plate space-y-2 transition-shadow duration-500 ${right ? 'shadow-[0_0_0_3px_var(--color-ohm)]' : ''}`}>
        {Array.from({ length: ROUND }, (_, i) => {
          const step = steps[i]
          return (
            <li key={i} className="flex items-center gap-3">
              <span aria-hidden="true" className="w-4 shrink-0 text-center text-lg font-extrabold text-volt">
                {i + 1}
              </span>
              {step ? (
                <button type="button" disabled={right} aria-label={`Take out step ${i + 1}: ${PIECES[step]}`} onClick={() => setSteps(steps.filter((s) => s !== step))} className="min-h-12 grow rounded-lg bg-bench-raised px-3 py-2 text-left leading-snug font-semibold text-chalk">
                  <span className="inline-block animate-pop motion-reduce:animate-none">{PIECES[step]}</span>
                </button>
              ) : (
                <span className="min-h-12 grow rounded-lg border-2 border-dashed border-bench-line">
                  <span className="sr-only">Step {i + 1}, empty</span>
                </span>
              )}
            </li>
          )
        })}
        <li className="list-none pt-1 pl-7 text-[15px] text-muted">Repeat until every town is locked.</li>
      </ol>

      <div role="group" aria-label="Steps" className="grid gap-2">
        {ORDER.filter((piece) => !steps.includes(piece)).map((piece) => (
          <button
            key={piece}
            type="button"
            disabled={complete}
            onClick={() => setSteps([...steps, piece])}
            className="min-h-11 rounded-lg border border-muted bg-white px-3 py-2 text-left text-[15px] leading-snug font-semibold shadow-[0_2px_0_#4b6268] transition-[transform,border-color] hover:border-petrol active:translate-y-0.5 disabled:border-dashed disabled:border-line disabled:bg-transparent disabled:text-muted disabled:shadow-none motion-reduce:transform-none"
          >
            {PIECES[piece]}
          </button>
        ))}
      </div>

      <Note>
        {right && (
          <p>
            <strong>That’s it.</strong> It gets every test map right. This method has a name.
          </p>
        )}
        {trouble && (
          <p>
            <strong>Not yet.</strong> <Explained trouble={trouble} /> Take out a step and try another.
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

function Explained({ trouble }: { trouble: Trouble }) {
  if (trouble.kind === 'no-town') return <>Step 1 has no town to work with. Each round has to pick one first.</>
  if (trouble.kind === 'never-locks') return <>No town is ever locked, so the rounds never end.</>
  const { map, town, claimed, truth } = trouble
  return (
    <>
      Take three roads: {map.roads.map((road) => `${roadName(road)} costs ${road.toll}`).join(', ')}.{' '}
      {claimed === null ? `Town ${town} never gets a tag.` : `This gives ${town} the tag ${claimed}. The real cheapest price is ${truth}.`}
    </>
  )
}
