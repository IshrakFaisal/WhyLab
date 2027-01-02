import { CurrentPlot } from '../../../components/boxes/BoxPlot'
import { Button } from '../../../components/ui/Button'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { takeReading } from '../../thevenin/readings'
import { HALVING_LOAD, PREDICTED_LOAD, WIRE } from '../lesson'
import type { StageProps } from './StageProps'

const KNOWN = [takeReading(WIRE), takeReading(HALVING_LOAD)]
/** Ohm's law for the load alone: wherever the answer is, it lies on this line. */
const LOAD_LINE = [{ x: 0, y: 0 }, { x: 12, y: 12 / PREDICTED_LOAD }]

export function Predict({ state, dispatch }: StageProps) {
  const { amps, locked } = state.prediction
  return (
    <>
      <p>So far: 3 A through plain wire, and half of that through 4 Ω. Now the load is doubled to 8 Ω, and waits unplugged.</p>
      <ValueSlider
        label="Current once it’s connected"
        unit="A"
        unitName="amperes"
        min={0}
        max={3}
        step={0.25}
        value={amps}
        onChange={(value) => dispatch({ type: 'predict', amps: value })}
        disabled={locked}
      />
      <CurrentPlot
        readings={KNOWN}
        curves={[{ name: '8 Ω load', points: LOAD_LINE, dashed: true, labelAt: { x: 8.9, y: 0.75 } }]}
        live={amps > 0 ? { x: Math.min(12, amps * PREDICTED_LOAD), y: amps } : null}
        summary={`Current against voltage. Measured: 3 amperes at 0 volts, and 1.5 amperes at 6 volts. Your prediction: ${amps} amperes.`}
      />
      <p className="text-sm text-muted">The dots are your two readings. By Ohm’s law, an 8 Ω load must sit somewhere on the dashed line.</p>
      {!locked && (
        <Button variant="quiet" disabled={amps === 0} onClick={() => dispatch({ type: 'lockPrediction' })}>
          Lock in my prediction
        </Button>
      )}
      <Note>{locked && <p>Locked in. Now let the box answer.</p>}</Note>
    </>
  )
}
