import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { ValueSlider } from '../../../components/ValueSlider'
import { MAIN_STEPS } from '../lesson'
import type { StageProps } from './StageProps'

const { tags } = MAIN_STEPS[1]!

export function Predict({ state: { prediction }, dispatch }: StageProps) {
  const { sure, tag, saved } = prediction
  return (
    <>
      <p>
        Each tag shows the cheapest price to that town <strong>found so far</strong>. Only the roads from A are known. The
        other tolls are hidden, and none of them is below zero.
      </p>
      <Choices
        legend="One of these tags can never drop, whatever the hidden tolls are. Which?"
        layout="grid grid-cols-3 gap-2"
        options={['B', 'C', 'D'].map((town) => ({ value: town, label: `${town}, at ${tags[town]!.cost}` }))}
        value={sure}
        onChange={(town) => dispatch({ type: 'predict', sure: town })}
        disabled={saved}
      />
      <div>
        <p className="font-bold">Now the road from C to D turns out to cost 3. What should D’s tag say?</p>
        <ValueSlider label="D’s tag" unit="" unitName="coins" min={0} max={12} step={1} value={tag} onChange={(value) => dispatch({ type: 'predict', tag: value })} disabled={saved} />
      </div>
      {!saved && (
        <Button variant="quiet" disabled={!sure || tag === 0} onClick={() => dispatch({ type: 'savePrediction' })}>
          Save my predictions
        </Button>
      )}
      <Note>{saved && <p>Saved. Now let the map answer.</p>}</Note>
    </>
  )
}
