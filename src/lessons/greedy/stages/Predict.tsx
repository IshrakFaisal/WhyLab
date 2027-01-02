import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { MACHINE_IDS, MACHINES } from '../../../simulations/greedy/tills'
import type { StageProps } from './StageProps'

export function Predict({ state: { prediction }, dispatch }: StageProps) {
  return (
    <>
      <p>Three more machines. They all take the biggest coin first, but each has its own set of coins.</p>
      <p>Two of them waste a coin on some amounts. One never does.</p>
      <Choices
        legend="Which one never wastes a coin?"
        options={MACHINE_IDS.map((id) => ({ value: id, label: `${id}: ${[...MACHINES[id]].reverse().join(', ')}` }))}
        value={prediction}
        onChange={(machine) => dispatch({ type: 'predict', machine })}
        disabled={prediction !== null}
      />
      <Note>{prediction && <p>Saved. Now run them and see.</p>}</Note>
    </>
  )
}
