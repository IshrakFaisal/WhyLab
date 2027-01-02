import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import type { Steeper } from '../lesson'
import type { StageProps } from './StageProps'

const STEEPER: { value: Steeper; label: string }[] = [
  { value: 'nearer', label: 'Nearer to the start' },
  { value: 'same', label: 'In the same place' },
  { value: 'further', label: 'Further from the start' },
]

export function Predict({ state: { prediction }, dispatch }: StageProps) {
  const { lands, steeper, saved } = prediction
  return (
    <>
      <p>A new curve. At 3 it is 6 above the rail, and its slope is 6: it drops 6 for each step to the left.</p>
      <div>
        <p className="font-bold">Where will the line from 3 meet the rail?</p>
        <ValueSlider label="The line lands at" unit="" unitName="" min={0} max={3} step={0.1} value={lands} onChange={(value) => dispatch({ type: 'predict', lands: value })} disabled={saved} />
      </div>
      <Choices
        legend="Same height, but a steeper curve. Where does its line land?"
        options={STEEPER}
        value={steeper}
        onChange={(value) => dispatch({ type: 'predict', steeper: value })}
        disabled={saved}
      />
      {!saved && (
        <Button variant="quiet" disabled={!steeper || lands === 3} onClick={() => dispatch({ type: 'savePrediction' })}>
          Save my predictions
        </Button>
      )}
      <Note>{saved && <p>Saved. Now follow the lines and see.</p>}</Note>
    </>
  )
}
