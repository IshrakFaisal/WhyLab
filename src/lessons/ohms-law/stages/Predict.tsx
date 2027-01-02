import { PredictionPlot } from '../../../components/graphs/PredictionPlot'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import type { LongerCoil } from '../lesson'
import type { StageProps } from './StageProps'

export const LONGER_OPTIONS: { value: LongerCoil; label: string }[] = [
  { value: 'double', label: 'Double' },
  { value: 'same', label: 'Stay the same' },
  { value: 'half', label: 'Halve' },
]

export function Predict({ state, dispatch }: StageProps) {
  const { current, longer, locked } = state.prediction
  return (
    <>
      <p>
        The bench is locked at 6 V and 10 cm of coil. The current is 0.60 A. Before you touch anything, commit to a
        prediction.
      </p>
      <div>
        <h3 className="mb-2 font-semibold">Double the battery to 12 V. Where will the current be?</h3>
        <PredictionPlot
          known={{ voltage: 6, current: 0.6 }}
          at={12}
          value={current}
          onChange={locked ? undefined : (value) => dispatch({ type: 'predict', current: value })}
        />
      </div>
      <Choices
        legend="Keep 12 V and double the coil to 20 cm. The current will:"
        layout="grid grid-cols-3 gap-2"
        options={LONGER_OPTIONS}
        value={longer}
        onChange={(value) => dispatch({ type: 'predict', longer: value })}
        disabled={locked}
      />
      {!locked && (
        <Button variant="quiet" disabled={!longer} onClick={() => dispatch({ type: 'lockPrediction' })}>
          Lock in my predictions
        </Button>
      )}
      <Note>{locked && <p>Locked in. Now let the circuit answer.</p>}</Note>
    </>
  )
}
