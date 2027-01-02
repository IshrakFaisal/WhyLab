import { useMemo, useState } from 'react'
import { AlterationSwitch } from '../components/AlterationSwitch'
import { MapSummary } from '../components/MapSummary'
import { PointResult } from '../components/PointResult'
import { TruthMapView } from '../components/TruthMapView'
import { Choices } from '../components/ui/Choices'
import { ValueSlider } from '../components/ValueSlider'
import { compare } from '../engine/truth-map/truth-map'
import { claimedCost, type ClaimId, CLAIMS, DETOUR, DIRECT, REBATE, ROUNDING, routeMap, trueCost } from '../simulations/dijkstra/route-map'
import { formatQuantity, formatShare } from '../utils/format'

const OPTIONS = CLAIMS.map(({ id, label }) => ({ value: id, label }))
const toHalf = (value: number) => Math.round(value * 2) / 2

/** The Truth Map for rules. Each point is a small map of its own, with one direct road and one detour. */
export function RouteMapPage() {
  const [claim, setClaim] = useState<ClaimId>('fewest')
  const [direct, setDirect] = useState(DIRECT.start)
  const [detour, setDetour] = useState(DETOUR.start)
  const [paying, setPaying] = useState(false)
  const map = useMemo(() => routeMap(claim, paying), [claim, paying])
  const actual = trueCost(direct, detour, paying)
  const predicted = claimedCost(claim, direct, detour, paying)
  const { label } = CLAIMS.find(({ id }) => id === claim)!
  const slider = ({ name, unit, unitName, min, max, step }: typeof DIRECT) => ({ label: name, unit, unitName, min, max, step: step! })

  return (
    <main tabIndex={-1} className="pb-10 outline-none">
      <header className="on-bench bench-surface text-chalk">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">Where is your rule true?</h1>
          <p className="mt-2 max-w-2xl text-chalk-muted">
            One road goes straight from A to G. A detour goes through B. Choose a rule, and the Truth Map tests it at {(DIRECT.count * DETOUR.count).toLocaleString('en-US')} pairs of
            prices. Agreement here means it matches the reference method, not that it is proved.
          </p>
        </div>
      </header>

      <div className="mx-auto mt-8 grid max-w-6xl gap-x-12 gap-y-6 px-4 sm:px-8 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-label="Rule">
          <Choices legend="Your rule" options={OPTIONS} value={claim} onChange={setClaim} />
        </section>

        <section aria-labelledby="map-title" className="grid min-w-0 content-start gap-5 sm:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <h2 id="map-title" className="text-xl font-extrabold tracking-tight sm:col-span-2">
            Truth Map
          </h2>
          <MapSummary map={map} />
          <TruthMapView
            map={map}
            xAxis={{ ...DIRECT, title: `${DIRECT.name} (${DIRECT.unitName})` }}
            yAxis={{ ...DETOUR, title: `${DETOUR.name}, in total (${DETOUR.unitName})` }}
            summary={`Truth Map of the rule: ${label}. It holds at ${map.holds.toLocaleString('en-US')} of ${map.total.toLocaleString('en-US')} tested points, ${formatShare(map.holds, map.total)}.`}
            selected={{ x: direct, y: detour }}
            onSelect={(point) => {
              setDirect(toHalf(point.x))
              setDetour(toHalf(point.y))
            }}
          />
          <PointResult
            conditions={`${formatQuantity(direct)} coins for the direct road and ${formatQuantity(detour)} for the detour`}
            unit=""
            claim="rule"
            reference="Cheapest"
            actual={actual}
            prediction={{ value: predicted, comparison: compare(predicted, actual, ROUNDING) }}
            tolerance={ROUNDING}
          />
        </section>

        <section aria-label="Conditions" className="space-y-6 lg:col-start-1 lg:row-start-2">
          <ValueSlider {...slider(DIRECT)} value={direct} onChange={setDirect} />
          <ValueSlider {...slider(DETOUR)} value={detour} onChange={setDetour} />
          <AlterationSwitch
            label="Let a road pay the driver"
            note={`The detour still costs the same in total, but its second road pays ${REBATE} coins and its first charges the rest.`}
            checked={paying}
            onChange={setPaying}
          />
        </section>
      </div>
    </main>
  )
}
