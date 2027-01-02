import type { ReactNode } from 'react'
import { type ConceptId, nounOf } from '../../concepts/concepts'
import { linkTo, type Page } from '../../hooks/useRoute'
import type { EndingStep } from '../../lessons/ending/ending'
import { FACTS } from '../../lessons/ending/laws'
import { WAYS } from '../../lessons/second-way/ways'
import { FooterBar } from '../lesson/LessonShell'
import { Button } from '../ui/Button'
import { Kind } from '../ui/Note'
import { LawNumber, NextOnMap, OnwardsBar } from './Onwards'
import { WriteChange } from './WriteChange'
import { WriteLaw } from './WriteLaw'
import { WriteMethod } from './WriteMethod'

interface Props {
  concept: ConceptId
  step: EndingStep
  onStep: (step: EndingStep) => void
  onRestart: () => void
  /** The law with the running circuit's own numbers. */
  live: ReactNode
  /** The opening puzzle, answered. */
  children: ReactNode
}

/** How every lesson ends: the puzzle answered, the law rebuilt, then its name and the next puzzle. */
export function Ending({ concept, step, onStep, onRestart, live, children }: Props) {
  if (step === 'write') {
    const onDone = () => onStep('found')
    if (concept === 'dijkstra') return <WriteMethod onDone={onDone} />
    return concept === 'greedy' ? <WriteChange onDone={onDone} /> : <WriteLaw concept={concept} onDone={onDone} />
  }
  if (step === 'solved') {
    return (
      <>
        <div className="space-y-5 pb-2">{children}</div>
        <FooterBar>
          <Button onClick={() => onStep('write')}>Write the {nounOf(concept)} down</Button>
        </FooterBar>
      </>
    )
  }

  const { kind, by, says, play } = FACTS[concept]
  const more: { page: Page; label: ReactNode }[] = [
    { page: 'second-way', label: `See it a second way: ${WAYS[concept].title}` },
    { page: 'lab', label: 'Open the free lab' },
    { page: 'truth-map', label: 'Open the Truth Map' },
  ]
  return (
    <>
      <div className="space-y-6 pb-2">
        <div className="space-y-3">
          <LawNumber concept={concept} />
          <p>{says}</p>
          <div className="plate animate-pop motion-reduce:animate-none">{live}</div>
          <p>{play}</p>
          <Kind>
            {kind}. {by}.
          </Kind>
        </div>
        <NextOnMap concept={concept} />
        <section>
          <h3 className="text-xl font-semibold">Or stay with this {nounOf(concept)}</h3>
          <ul className="mt-1">
            {more.map(({ page, label }) => (
              <li key={page} className="border-b border-line">
                <a href={linkTo(concept, page)} className="flex min-h-12 items-center justify-between gap-3 py-2 font-semibold hover:text-petrol-bright">
                  {label}
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onRestart} className="mt-1 min-h-11 text-[15px] text-muted underline underline-offset-4 hover:text-ink">
            Start the lesson again
          </button>
        </section>
      </div>
      <OnwardsBar concept={concept} />
    </>
  )
}
