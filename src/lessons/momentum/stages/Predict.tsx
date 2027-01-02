import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import type { HeadOn } from '../lesson'
import type { StageProps } from './StageProps'

const HEAD_ON: { value: HeadOn; label: string }[] = [
  { value: 'stop', label: 'They stop dead' },
  { value: 'right', label: 'They roll on together' },
  { value: 'apart', label: 'They bounce apart' },
]

export function Predict({ state: { prediction }, dispatch }: StageProps) {
  const { pair, headOn, saved } = prediction
  return (
    <>
      <p>Both crashes use putty, so the carts stick. In the first, the parked cart is twice as heavy.</p>
      <div>
        <p className="font-bold">1 kg at 3 m/s hits 2 kg at rest. How fast does the pair go?</p>
        <ValueSlider label="Speed of the pair" unit="m/s" unitName="metres per second" min={0} max={3} step={0.25} value={pair} onChange={(value) => dispatch({ type: 'predict', pair: value })} disabled={saved} />
      </div>
      <Choices
        legend="Two 1 kg carts meet head on, each at 3 m/s. What then?"
        options={HEAD_ON}
        value={headOn}
        onChange={(value) => dispatch({ type: 'predict', headOn: value })}
        disabled={saved}
      />
      {!saved && (
        <Button variant="quiet" disabled={!headOn || pair === 0} onClick={() => dispatch({ type: 'savePrediction' })}>
          Save my predictions
        </Button>
      )}
      <Note>{saved && <p>Saved. Now let the track answer.</p>}</Note>
    </>
  )
}
