import { useMemo, useState } from 'react'
import { AlterationSwitch } from '../components/AlterationSwitch'
import { MapSummary } from '../components/MapSummary'
import { TruthMapView } from '../components/TruthMapView'
import { Choices } from '../components/ui/Choices'
import { ValueSlider } from '../components/ValueSlider'
import { MAX_ROUNDS } from '../engine/numerical-methods/newton'
import { claimOf, MAP_CLAIMS, type MapClaim, SHIFT, START, startMap, trialAt } from '../simulations/newton-raphson/start-map'
import { formatQuantity, formatReading, formatShare } from '../utils/format'

const OPTIONS = MAP_CLAIMS.map(({ id, label }) => ({ value: id, label }))
const snap = (value: number) => Math.round(value * 20) / 20 || 0

/** The Truth Map for starts. Each point is one start on one curve, followed to its end. */
export function StartMapPage() {
  const [claim, setClaim] = useState<MapClaim>('every')
  const [start, setStart] = useState(START.start)
  const [c, setC] = useState(SHIFT.start)
  const [standing, setStanding] = useState(false)
  const map = useMemo(() => startMap(claim, standing), [claim, standing])
  const trial = trialAt(start, c, standing)
  const { run } = trial
  const { label, says, holds } = claimOf(claim)
  const held = holds(trial)
  const lines = run.guesses.length - 1
  const happens = {
    arrived: `reaches ${formatReading(run.guesses.at(-1)!)} in ${lines} ${lines === 1 ? 'line' : 'lines'}`,
    flat: 'the curve is level, so there is no next guess',
    repeats: `repeats ${run.cycle?.map((x) => formatReading(x)).join(', ')} for ever`,
    'runs-away': 'runs away',
    'gave-up': `still wandering after ${MAX_ROUNDS} lines`,
  }[run.outcome]
  const slider = ({ name, min, max, step }: typeof START) => ({ label: name, unit: '', unitName: '', min, max, step: step! })

  return (
    <main tabIndex={-1} className="pb-10 outline-none">
      <header className="on-bench bench-surface text-chalk">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">Which starts get there?</h1>
          <p className="mt-2 max-w-2xl text-chalk-muted">
            Every point is one start on the curve x³ − 2x + c, followed line by line. Choose a claim, and the Truth Map tests it at {(START.count * SHIFT.count).toLocaleString('en-US')} points.
            Agreement here means it held at those points, not that it is proved.
          </p>
        </div>
      </header>

      <div className="mx-auto mt-8 grid max-w-6xl gap-x-12 gap-y-6 px-4 sm:px-8 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-label="Claim">
          <Choices legend="Your claim" options={OPTIONS} value={claim} onChange={setClaim} />
        </section>

        <section aria-labelledby="map-title" className="grid min-w-0 content-start gap-5 sm:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <h2 id="map-title" className="text-xl font-extrabold tracking-tight sm:col-span-2">
            Truth Map
          </h2>
          <MapSummary map={map} />
          <TruthMapView
            map={map}
            xAxis={{ ...START, title: 'Start' }}
            yAxis={{ ...SHIFT, title: 'c, which lifts the curve' }}
            summary={`Truth Map of the claim: ${label}. It holds at ${map.holds.toLocaleString('en-US')} of ${map.total.toLocaleString('en-US')} tested points, ${formatShare(map.holds, map.total)}.`}
            selected={{ x: start, y: c }}
            onSelect={(point) => {
              setStart(snap(point.x))
              setC(snap(point.y))
            }}
          />
          <div role="status" aria-label="Selected point" aria-atomic="true" className="min-h-36 sm:col-start-2 sm:row-start-2">
            <p>
              At start {formatQuantity(start)} and c = {formatQuantity(c)}
            </p>
            <p className={`text-2xl font-semibold ${held ? 'text-holds-ink' : 'text-fails-ink'}`}>
              {held ? '✓ Claim holds' : '✗ Claim fails'}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3">
              <div>
                <dt className="text-sm text-muted">Your claim</dt>
                <dd className="font-semibold">{says(trial)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">What happens</dt>
                <dd className="font-semibold">{happens}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section aria-label="Conditions" className="space-y-6 lg:col-start-1 lg:row-start-2">
          <ValueSlider {...slider(START)} value={start} onChange={setStart} />
          <ValueSlider {...slider(SHIFT)} value={c} onChange={setC} />
          <AlterationSwitch
            label="Stand the curve up at its crossings"
            note="Uses the cube root of the same curve. It crosses in the same places, but straight up, and the method needs a slope there."
            checked={standing}
            onChange={setStanding}
          />
        </section>
      </div>
    </main>
  )
}
