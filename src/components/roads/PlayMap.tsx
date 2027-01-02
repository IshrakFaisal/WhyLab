import type { Road } from '../../engine/graph-algorithms/graph'
import { roadBetween } from '../../engine/graph-algorithms/graph'
import { dijkstra, routeTo } from '../../engine/graph-algorithms/locking'
import { type RoadMap, START } from '../../simulations/dijkstra/maps'
import { Controls } from '../bench/Controls'
import { ValueSlider } from '../ValueSlider'
import { roadName, TownMap } from './TownMap'

interface Props {
  map: RoadMap
  road: { from: string; to: string }
  onRoad: (road: Road) => void
  onToll: (toll: number) => void
}

/** The finished map with every toll free. The cheapest route follows each change. */
export function PlayMap({ map, road, onRoad, onToll }: Props) {
  const run = dijkstra(map, START).at(-1)!
  const chosen = roadBetween(map, road.from, road.to)!
  return (
    <TownMap
      map={map}
      label="Map of towns and toll roads"
      caption="Tap a toll to change it."
      tags={Object.fromEntries(Object.entries(run.tags).map(([town, { cost }]) => [town, cost]))}
      locked={run.locked}
      route={routeTo(run, map.goal)}
      onRoad={onRoad}
      selected={roadName(chosen)}
      below={5}
    >
      <Controls>
        <div className="mx-auto w-full max-w-md">
          <ValueSlider label={`Toll on ${roadName(chosen)}`} unit="" unitName="coins" min={0} max={20} step={1} value={chosen.toll} onChange={onToll} />
        </div>
      </Controls>
    </TownMap>
  )
}
