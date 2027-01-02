import { useState } from 'react'
import { Offers } from '../components/roads/Offers'
import { RouteCost } from '../components/roads/RouteCost'
import { Stepper } from '../components/roads/Stepper'
import { TagTable } from '../components/roads/TagTable'
import { roadName, TownMap } from '../components/roads/TownMap'
import { Button } from '../components/ui/Button'
import { LabLayout } from '../components/ui/LabLayout'
import { ValueSlider } from '../components/ValueSlider'
import { roadBetween } from '../engine/graph-algorithms/graph'
import { routeTo } from '../engine/graph-algorithms/locking'
import { addTown, MAX_TOWNS, PAYING_COUNTY, removeRoad, removeTown, setRoad, TOLLS } from '../simulations/dijkstra/edit'
import { generateMap, MAIN_MAP, roadEngine, type RoadMap } from '../simulations/dijkstra/maps'
import { formatQuantity } from '../utils/format'
import { knowsLawOf } from '../utils/progress'

/** The map with every town, road and toll free, and the method one step at a time. */
export function DijkstraLab() {
  const [map, setMap] = useState<RoadMap>(MAIN_MAP)
  const [shown, setShown] = useState(1)
  const [ends, setEnds] = useState({ from: 'A', to: 'B' })
  const [seed, setSeed] = useState(0)
  const [knows] = useState(() => knowsLawOf('dijkstra'))

  const { steps, truth } = roadEngine.run(map)
  const last = steps.length - 1
  const at = Math.min(shown, last)
  const run = steps[at]!
  const road = roadBetween(map, ends.from, ends.to)
  const finished = at === last
  const wrong = finished && !truth.negativeLoop ? map.towns.find((town) => run.tags[town] && run.tags[town].cost !== truth.costs[town]) : undefined
  const route = finished && !wrong && !truth.negativeLoop ? routeTo(run, map.goal) : []

  /** A changed map keeps its step, so the effect of one toll is easy to see. */
  const open = (next: RoadMap) => {
    setMap(next)
    setShown(1)
    setEnds({ from: next.roads[0]!.from, to: next.roads[0]!.to })
  }

  return (
    <LabLayout
      bench={
        <TownMap
          map={map}
          label="Map of towns and toll roads"
          caption="A dashed tag may still drop. A solid tag with a padlock is locked. Tap a toll to change its road."
          tags={Object.fromEntries(Object.entries(run.tags).map(([town, { cost }]) => [town, cost]))}
          locked={run.locked}
          last={finished ? null : run.last}
          route={route}
          wrong={wrong}
          onRoad={({ from, to }) => setEnds({ from, to })}
          selected={road && roadName(road)}
          below={6}
        >
          <Stepper at={at} last={last} onStep={setShown} />
        </TownMap>
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Change the map, then step through the method{knows ? ', Dijkstra’s algorithm,' : ''} with the arrows under it.</p>
        </div>

        <div aria-live="polite">
          {truth.negativeLoop ? (
            <p className="rounded-lg bg-fails-soft px-4 py-3">
              <strong>This map has no cheapest route.</strong> One loop pays out more than it costs, so a driver could go round it for ever. A two-way road
              with a negative toll does this by itself.
            </p>
          ) : wrong ? (
            <p className="rounded-lg bg-fails-soft px-4 py-3">
              <strong>The method is wrong at {wrong}.</strong> It locked {formatQuantity(run.tags[wrong]!.cost)}, but the Bellman–Ford method finds{' '}
              {formatQuantity(truth.costs[wrong]!)}. A road that pays made a lower price arrive after the lock.
            </p>
          ) : finished && route.length > 1 ? (
            <div className="plate">
              <RouteCost map={map} route={route} />
            </div>
          ) : finished ? (
            <p className="rounded-lg bg-petrol/10 px-4 py-3">No route reaches {map.goal}. Every town that can be reached is locked.</p>
          ) : (
            <div className="min-h-28 rounded-lg bg-petrol/10 px-4 py-3">{at === 0 ? <p>A starts with tag 0. Nothing is locked yet.</p> : <Offers run={run} />}</div>
          )}
        </div>

        <section aria-label="Road" className="space-y-2">
          <h2 className="text-xl font-semibold">Roads</h2>
          <div className="grid grid-cols-2 gap-3">
            <TownChoice label="From" towns={map.towns} value={ends.from} onChange={(from) => setEnds({ ...ends, from })} />
            <TownChoice label="To" towns={map.towns} value={ends.to} onChange={(to) => setEnds({ ...ends, to })} />
          </div>
          {road ? (
            <>
              <ValueSlider label={`Toll on ${roadName(road)}`} unit="" unitName="coins" {...TOLLS} step={1} value={road.toll} onChange={(toll) => setMap(setRoad(map, road.from, road.to, toll, road.oneWay ?? false))} />
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={road.oneWay ?? false}
                  onChange={(event) => setMap(setRoad(map, ends.from, ends.to, road.toll, event.target.checked))}
                  className="size-5 accent-petrol"
                />
                One way, from {road.oneWay ? road.from : ends.from} to {road.oneWay ? road.to : ends.to}
              </label>
              <Button variant="quiet" disabled={map.roads.length === 1} onClick={() => setMap(removeRoad(map, road.from, road.to))}>
                Remove {roadName(road)}
              </Button>
            </>
          ) : (
            <Button disabled={ends.from === ends.to} onClick={() => setMap(setRoad(map, ends.from, ends.to, 5, false))}>
              {ends.from === ends.to ? 'Choose two towns' : `Build ${ends.from}–${ends.to}`}
            </Button>
          )}
        </section>

        <section aria-label="Towns and maps" className="space-y-2">
          <h2 className="text-xl font-semibold">Towns and maps</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="quiet"
              disabled={map.towns.length === MAX_TOWNS}
              onClick={() => {
                const bigger = addTown(map)
                setMap(bigger)
                const added = bigger.towns.at(-1)!
                // Starts from its nearest neighbour, so the new road crosses nothing.
                setEnds({ from: added === 'H' ? 'E' : 'C', to: added })
              }}
            >
              Add a town
            </Button>
            <Button
              variant="quiet"
              disabled={map.towns.length === MAIN_MAP.towns.length}
              onClick={() => {
                setMap(removeTown(map))
                setEnds({ from: 'A', to: 'B' })
              }}
            >
              Remove {map.towns.length > MAIN_MAP.towns.length ? map.towns.at(-1) : 'town'}
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                open(generateMap(seed, 7))
                setSeed(seed + 1)
              }}
            >
              New map
            </Button>
            <Button variant="quiet" onClick={() => open(PAYING_COUNTY)}>
              A road that pays
            </Button>
            <Button variant="quiet" onClick={() => open(MAIN_MAP)}>
              First map
            </Button>
          </div>
        </section>

        <TagTable towns={map.towns} run={run} />

        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this map assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>A toll is paid on every trip along a road, and never changes while the van drives.</li>
            <li>The length of a road as drawn means nothing. Only its toll counts.</li>
            <li>When two tags tie, the town earlier in the alphabet is locked first. Either choice gives the same prices.</li>
            <li>Every result is compared with the Bellman–Ford method, which also handles negative tolls.</li>
          </ul>
        </details>
        <p>
          Think you have a rule?{' '}
          <a href="#/dijkstra/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}

function TownChoice({ label, towns, value, onChange }: { label: string; towns: readonly string[]; value: string; onChange: (town: string) => void }) {
  return (
    <label className="font-medium">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-muted bg-white px-2 font-bold">
        {towns.map((town) => (
          <option key={town}>{town}</option>
        ))}
      </select>
    </label>
  )
}
