import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Hunch } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS: { value: Hunch; label: string }[] = [
  { value: 'always', label: 'Yes. Big coins always save coins' },
  { value: 'sometimes', label: 'For 6, yes. Maybe not for every amount' },
  { value: 'never', label: 'No, not even for 6' },
]

const ANSWERS: Record<Hunch, string> = {
  always: 'Most people pay like this, and it feels right.',
  sometimes: 'A careful answer.',
  never: 'Then you must have another way in mind.',
}

export function Wonder({ state: { hunch }, dispatch }: StageProps) {
  return (
    <>
      <p>
        This machine pays out with coins of 4, 3 and 1. Its rule is simple: <strong>always take the biggest coin that still fits</strong>.
      </p>
      <p>To pay 6, it drops a 4. Another 4 is too big now, and so is a 3. So two 1s follow. That is three coins.</p>
      <Choices
        legend="Is its rule the way to use the fewest coins?"
        options={OPTIONS}
        value={hunch}
        onChange={(value) => dispatch({ type: 'hunch', hunch: value })}
        disabled={hunch !== null}
      />
      <Note>{hunch && <p>{ANSWERS[hunch]} Take over the coins and see whether you can do better.</p>}</Note>
    </>
  )
}
