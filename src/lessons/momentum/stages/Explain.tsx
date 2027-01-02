import type { ReactNode } from 'react'
import { Part } from '../../../components/track/Symbols'
import { Kind } from '../../../components/ui/Note'
import { collide, type Crash, energyOf, momentumOf } from '../../../engine/mechanics/collision'
import { RUB_SECONDS, speedsAfter } from '../../../simulations/momentum/crashes'
import { formatReading } from '../../../utils/format'
import { ENERGY_REASON, FRICTION_REASON, WHY } from '../lesson'
import type { StageProps } from './StageProps'

const after = collide(WHY)
const [gain1, gain2] = [WHY.m1 * (after.v1 - WHY.v1), WHY.m2 * (after.v2 - WHY.v2)]

const STEPS: { title: string; kind: string; line: ReactNode; body: ReactNode }[] = [
  {
    title: 'The carts push each other equally hard',
    kind: 'Newton’s third law, found by measuring',
    line: 'push on cart 1 = −(push on cart 2)',
    body: 'While they touch, cart 1 pushes cart 2 to the right. Cart 2 pushes back to the left, just as hard. That is true even when one cart is much heavier.',
  },
  {
    title: 'Both pushes last equally long',
    kind: 'Newton’s second law',
    line: (
      <>
        push × time = change in <Part q="m" cart={1} />
        <Part q="v" cart={1} />
      </>
    ),
    body: 'A push changes a cart’s mass times velocity, and a longer push changes it more. One cart can’t touch the other for longer than it is touched, so the time is the same for both.',
  },
  {
    title: 'So the changes cancel',
    kind: 'Result: it follows from those two laws',
    line: (
      <>
        {formatReading(gain1)} + {formatReading(gain2)} = {formatReading(gain1 + gain2)}
      </>
    ),
    body: `In this crash cart 1 changes by ${formatReading(gain1)} kg·m/s and cart 2 by ${formatReading(gain2)} kg·m/s. Whatever one cart gains, the other loses. Putty or spring makes no difference.`,
  },
  {
    title: 'Energy is another story',
    kind: 'What is not kept',
    line: null,
    body: 'Kinetic energy is ½mv² for each cart. Lower the bounciness and watch both totals.',
  },
  {
    title: 'When something else pushes too',
    kind: 'Limit: no push from outside',
    line: null,
    body: `Now the track rubs on the carts. Launch them. The totals are read half a second after the crash.`,
  },
]

export function Explain({ state: { reason, crash, friction, phase } }: StageProps) {
  const { title, kind, line, body } = STEPS[reason]!
  return (
    <>
      {reason === 0 && <p>Your total survived every test. Now see why it has to. The carts are held here at the moment they touch.</p>}
      {reason > 0 && reason < ENERGY_REASON && (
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
        {line && <p className="text-xl font-medium">{line}</p>}
        <p>{body}</p>
        {reason === ENERGY_REASON && <Energy crash={crash} />}
        {reason === FRICTION_REASON && <Friction crash={crash} friction={friction} done={phase === 'done'} />}
      </div>
    </>
  )
}

const Figures = ({ rows }: { rows: { name: string; before: number; after: number; unit: string }[] }) => (
  <table className="w-full text-left">
    <thead>
      <tr className="border-b border-muted text-sm text-muted">
        <th scope="col" className="py-1.5 font-semibold">
          Total
        </th>
        <th scope="col" className="py-1.5 font-semibold">
          Before
        </th>
        <th scope="col" className="py-1.5 font-semibold">
          After
        </th>
      </tr>
    </thead>
    <tbody>
      {rows.map(({ name, before, after: then, unit }) => (
        <tr key={name} className="border-b border-line">
          <th scope="row" className="py-1.5 font-medium">
            {name}
          </th>
          <td className="py-1.5 font-mono">
            {formatReading(before)} {unit}
          </td>
          <td className="py-1.5 font-mono font-semibold">
            {formatReading(then)} {unit}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
)

function Energy({ crash }: { crash: Crash }) {
  const then = collide(crash)
  const lost = energyOf(crash, crash) - energyOf(crash, then)
  return (
    <>
      <Figures
        rows={[
          { name: 'Momentum', before: momentumOf(crash, crash), after: momentumOf(crash, then), unit: 'kg·m/s' },
          { name: 'Kinetic energy', before: energyOf(crash, crash), after: energyOf(crash, then), unit: 'J' },
        ]}
      />
      <p>
        {lost < 5e-4
          ? 'At bounciness 1, kinetic energy is kept as well. That is a special case, called an elastic collision.'
          : `${formatReading(lost)} J of motion is gone. It bent the bumper and warmed the carts. Energy as a whole is still conserved, but it can change form. Momentum has no other form to hide in.`}
      </p>
    </>
  )
}

function Friction({ crash, friction, done }: { crash: Crash; friction: number; done: boolean }) {
  if (!done) return <p className="text-[15px] text-muted">A higher friction coefficient means a rougher track.</p>
  const before = momentumOf(crash, crash)
  const carts = momentumOf(crash, speedsAfter(crash, friction))
  const ground = before - carts
  return (
    <div className="animate-enter space-y-3 motion-reduce:animate-none">
      <Figures
        rows={[
          { name: 'Both carts', before, after: carts, unit: 'kg·m/s' },
          { name: 'The ground', before: 0, after: ground, unit: 'kg·m/s' },
          { name: 'All three', before, after: carts + ground, unit: 'kg·m/s' },
        ]}
      />
      <p>
        {ground > 5e-4
          ? `In ${RUB_SECONDS} s, the carts alone lost ${formatReading(ground)} kg·m/s, so your formula fails for them. But nothing disappeared. While the track held the carts back, they dragged it forwards just as hard. Count the ground, and momentum is still conserved. The Earth is so heavy that nobody sees it move.`
          : 'Without friction, nothing from outside pushes along the track, and the carts keep it all.'}
      </p>
    </div>
  )
}
