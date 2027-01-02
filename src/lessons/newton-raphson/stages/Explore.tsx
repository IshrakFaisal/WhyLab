import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { atCrossing, guessOf } from '../../../simulations/newton-raphson/bench'
import { formatReading } from '../../../utils/format'
import type { StageProps } from './StageProps'

export function Explore({ state: { bench, met } }: StageProps) {
  const place = atCrossing(bench)
  return (
    <>
      <p>Drag the brass bead along the rail to choose a start. Then follow the lines until the guess stops moving.</p>
      <p className="text-[15px] text-muted">The height is how far the curve is above the rail. The slope is how much it climbs for one step to the right.</p>
      <ul className="space-y-3">
        <Goal done={met[0]!}>Start between 0 and 1, and still reach the crossing on the right.</Goal>
        <Goal done={met[1]!}>Reach the other crossing.</Goal>
        <Goal done={met[2]!}>Find a start whose line never comes down to the rail.</Goal>
      </ul>
      <Note>
        {bench.stuck ? (
          <p>
            <strong>Level.</strong> The slope is 0 here, so the line runs alongside the rail for ever. There is no next guess.
          </p>
        ) : place !== null ? (
          <p>
            <strong>You are there.</strong> From {formatReading(bench.start)} to {formatReading(guessOf(bench))} in {bench.rounds} {bench.rounds === 1 ? 'line' : 'lines'}.
            {bench.start > 0 && bench.start < 1 ? ' The first line shot far past it, and the next ones came back.' : ''}
          </p>
        ) : (
          bench.rounds > 0 && <p>The guess is now {formatReading(guessOf(bench))}. Keep going.</p>
        )}
      </Note>
    </>
  )
}
