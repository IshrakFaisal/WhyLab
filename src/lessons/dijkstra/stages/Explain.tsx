import type { ReactNode } from 'react'
import { Offers } from '../../../components/roads/Offers'
import { TagTable } from '../../../components/roads/TagTable'
import { Kind } from '../../../components/ui/Note'
import { bellmanFord } from '../../../engine/graph-algorithms/bellman-ford'
import { dijkstra } from '../../../engine/graph-algorithms/locking'
import { MAIN_MAP, payingMap, START } from '../../../simulations/dijkstra/maps'
import { formatQuantity } from '../../../utils/format'
import { MAIN_STEPS, PAYING_REASON, STEPS_REASON } from '../lesson'
import type { StageProps } from './StageProps'

const STEPS: { title: string; kind: string; line: ReactNode; body: string }[] = [
  {
    title: 'A tag is a real route',
    kind: 'Definition',
    line: 'tag = price of a route someone has found',
    body: 'F’s tag says 4, because A → C → F costs 2 + 2. So the cheapest price to F is 4 or less. The only open question is whether it could be less.',
  },
  {
    title: 'Every other way in starts with a higher tag',
    kind: 'What the map shows',
    line: 'D has 5, B has 7, and F has only 4',
    body: 'A and C are locked, and all their roads have been offered. Any other route to F has to leave them through a different waiting town first. That alone costs at least 5.',
  },
  {
    title: 'Driving on never makes it cheaper',
    kind: 'The one assumption: no toll is below zero',
    line: 'at least 5, plus more tolls, is never under 4',
    body: 'Each further road adds its toll. So no detour can come back and beat the lowest tag. F can be locked at 4 for good.',
  },
  {
    title: 'So one lock per town is enough',
    kind: 'Result, a theorem',
    line: '7 towns, 7 locks, instead of 21 routes',
    body: 'The same argument works after every lock. Step through the whole run and watch the locked prices only ever go up.',
  },
  {
    title: 'When a road pays you',
    kind: 'Limit',
    line: null,
    body: 'These roads are one-way. Lower the toll from C to B below zero, as if that road paid the driver.',
  },
]

export function Explain({ state: { reason, shown, pay } }: StageProps) {
  const { title, kind, line, body } = STEPS[reason]!
  return (
    <>
      {reason === 0 && <p>Your rule fits every test. Now see why it has to. Two towns are locked, and F has the lowest tag.</p>}
      {reason > 0 && reason < PAYING_REASON && (
        <ol className="space-y-2" aria-label="Links so far">
          {STEPS.slice(0, reason).map((earlier) => (
            <li key={earlier.title} className="border-b border-line pb-2 text-[15px] text-muted">
              {earlier.line}
            </li>
          ))}
        </ol>
      )}
      <div key={reason} className="animate-enter space-y-3 motion-reduce:animate-none">
        <div>
          <Kind>{kind}</Kind>
          <h3 className="text-xl font-semibold">{title}</h3>
        </div>
        {line && <p className="text-lg font-medium">{line}</p>}
        <p>{body}</p>
        {reason === STEPS_REASON && (
          <>
            <div className="min-h-32 rounded-lg bg-petrol/10 px-4 py-3" aria-live="polite">
              {shown === 0 ? <p>A starts with tag 0. Nothing is locked yet.</p> : <Offers run={MAIN_STEPS[shown]!} />}
            </div>
            <TagTable towns={MAIN_MAP.towns} run={MAIN_STEPS[shown]!} />
          </>
        )}
        {reason === PAYING_REASON && <Paying toll={pay} />}
      </div>
    </>
  )
}

function Paying({ toll }: { toll: number }) {
  const map = payingMap(toll)
  const claimed = dijkstra(map, START).at(-1)!.tags.B!.cost
  const truth = bellmanFord(map, START).costs.B!
  return (
    <>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-sm text-muted">The method locks B at</dt>
          <dd className="font-mono text-2xl font-semibold">{formatQuantity(claimed)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Real cheapest price</dt>
          <dd className="font-mono text-2xl font-semibold">{formatQuantity(truth)}</dd>
        </div>
      </dl>
      <p>
        {claimed !== truth
          ? `The method fails. It locked B at 2 first, then the road through C turned out to cost 5 − ${-toll} = ${formatQuantity(truth)}. A lower price arrived after the lock.`
          : toll < 0
            ? `The method is still right here, but only by luck. Going through C costs ${5 + toll}, which doesn’t beat 2. The promise is gone.`
            : 'No toll is below zero, so the method is safe.'}
      </p>
      <p>
        With negative tolls, use the Bellman–Ford method, which checks every road repeatedly. It gave the real price here. If a whole loop pays
        out, there is no cheapest route at all: you could go round for ever.
      </p>
    </>
  )
}
