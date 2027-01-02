import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { type Hunch, OPENING_LINES } from '../lesson'
import type { StageProps } from './StageProps'

const OPTIONS = ([2, 5, 11] as Hunch[]).map((count) => ({ value: String(count), label: `About ${count}` }))

export function Wonder({ state: { hunch, bench }, dispatch }: StageProps) {
  const done = bench.rounds >= OPENING_LINES
  return (
    <>
      <p>
        Which number, times itself, makes exactly 2? No fraction does. Its decimals never end and never repeat. So how does a calculator find it?
      </p>
      <p>
        The brass curve is x² − 2. Where it meets the rail its height is 0, and there x × x is exactly 2. Start at 1, lay a straight rod against the curve, and follow
        it to the rail. That is your next guess.
      </p>
      <Choices
        legend="After four lines, how many decimals will be right?"
        layout="grid grid-cols-3 gap-2"
        options={OPTIONS}
        value={hunch === null ? null : String(hunch)}
        onChange={(value) => dispatch({ type: 'hunch', hunch: Number(value) as Hunch })}
        disabled={hunch !== null}
      />
      <Note>
        {hunch !== null &&
          (done ? (
            <p>
              <strong>Eleven.</strong> {hunch === 11 ? 'You called it. ' : ''}The counter went 0, 2, 5, 11. Every line about doubles what was right before. Why would a straight line know that?
            </p>
          ) : (
            <p>{bench.rounds ? `${OPENING_LINES - bench.rounds} more to go. Watch the underlined digits.` : 'Now follow the line, four times.'}</p>
          ))}
      </Note>
    </>
  )
}
