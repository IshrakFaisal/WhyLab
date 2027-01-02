import { BoxPlot } from '../../../components/boxes/BoxPlot'
import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { PREDICTED_LOAD, WONDER_LOAD } from '../lesson'
import { takeReading } from '../readings'
import type { StageProps } from './StageProps'

const KNOWN = [takeReading(null), takeReading(WONDER_LOAD)]
/** Ohm's law for the load alone: wherever the answer is, it lies on this line. */
const LOAD_LINE = [{ x: 0, y: 0 }, { x: 12 / PREDICTED_LOAD, y: 12 }]

export function Predict({ state, dispatch }: StageProps) {
  const { volts, locked } = state.prediction
  return (
    <>
      <p>So far: 12 V with nothing connected, and 8 V with an 8 Ω load. Now the load is halved to 4 Ω, and waits unplugged.</p>
      <ValueSlider
        label="Voltage once it’s connected"
        unit="V"
        unitName="volts"
        min={0}
        max={12}
        step={0.5}
        value={volts}
        onChange={(value) => dispatch({ type: 'predict', volts: value })}
        disabled={locked}
      />
      <BoxPlot
        readings={KNOWN}
        curves={[{ name: '4 Ω load', points: LOAD_LINE, dashed: true, labelAt: { x: 1.95, y: 10.6 } }]}
        live={volts > 0 ? { x: volts / PREDICTED_LOAD, y: volts } : null}
        summary={`Voltage against current. Measured: 12 volts at 0 amperes, and 8 volts at 1 ampere. Your prediction: ${volts} volts.`}
      />
      <p className="text-sm text-muted">The dots are your two readings. By Ohm’s law, a 4 Ω load must sit somewhere on the dashed line.</p>
      {!locked && (
        <Button variant="quiet" disabled={volts === 0} onClick={() => dispatch({ type: 'lockPrediction' })}>
          Lock in my prediction
        </Button>
      )}
      <Note>{locked && <p>Locked in. Now let the boxes answer.</p>}</Note>
    </>
  )
}
