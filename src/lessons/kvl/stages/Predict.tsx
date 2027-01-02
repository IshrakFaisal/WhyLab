import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { canLock, PREDICTED } from '../lesson'
import type { StageProps } from './StageProps'

export function Predict({ state, dispatch }: StageProps) {
  const { volts, locked } = state.prediction
  return (
    <>
      <p>New coils: 1 Ω, 2 Ω and 3 Ω. The battery supplies 12 V, and the switch is still open.</p>
      <fieldset className="min-w-0 space-y-3">
        <legend className="mb-2 font-semibold">What will each coil’s meter read once you close it?</legend>
        {PREDICTED.map((ohms, coil) => (
          <ValueSlider
            key={coil}
            label={`Coil ${coil + 1}, ${ohms} Ω`}
            unit="V"
            unitName="volts"
            min={0}
            max={12}
            step={0.5}
            value={volts[coil]!}
            onChange={(value) => dispatch({ type: 'predict', coil, volts: value })}
            disabled={locked}
          />
        ))}
      </fieldset>
      {!locked && (
        <Button variant="quiet" disabled={!canLock(state)} onClick={() => dispatch({ type: 'lockPrediction' })}>
          Lock in my predictions
        </Button>
      )}
      <Note>{locked && <p>Locked in. Now let the circuit answer.</p>}</Note>
    </>
  )
}
