import { ValueSlider } from '../../../components/ValueSlider'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { Afterwards } from '../lesson'
import type { StageProps } from './StageProps'

const AFTERWARDS: { value: Afterwards; label: string }[] = [
  { value: 'less', label: 'Less' },
  { value: 'same', label: 'The same' },
  { value: 'more', label: 'More' },
]

export function Predict({ state, dispatch }: StageProps) {
  const { first, second, afterwards, locked } = state.prediction
  const slider = { unit: 'A', unitName: 'amperes', min: 0, max: 2.4, step: 0.1, disabled: locked }
  return (
    <>
      <p>
        The switch is open. Branch 1 has 10 Ω and branch 2 has 20 Ω. When you close it, the main meter will read 1.80 A.
      </p>
      <fieldset className="min-w-0">
        <legend className="mb-2 font-semibold">How much will each branch carry?</legend>
        <ValueSlider {...slider} label="Branch 1, 10 Ω" value={first} onChange={(value) => dispatch({ type: 'predict', first: value })} />
        <ValueSlider {...slider} label="Branch 2, 20 Ω" value={second} onChange={(value) => dispatch({ type: 'predict', second: value })} />
      </fieldset>
      <Choices
        legend="The branches meet again after the coils. Compared with the main meter, what will the return meter read?"
        layout="grid grid-cols-3 gap-2"
        options={AFTERWARDS}
        value={afterwards}
        onChange={(value) => dispatch({ type: 'predict', afterwards: value })}
        disabled={locked}
      />
      {!locked && (
        <Button variant="quiet" disabled={!afterwards} onClick={() => dispatch({ type: 'lockPrediction' })}>
          Lock in my predictions
        </Button>
      )}
      <Note>{locked && <p>Locked in. Now let the circuit answer.</p>}</Note>
    </>
  )
}
