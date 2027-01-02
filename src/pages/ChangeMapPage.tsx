import { useMemo, useState } from 'react'
import { AlterationSwitch } from '../components/AlterationSwitch'
import { MapSummary } from '../components/MapSummary'
import { PointResult } from '../components/PointResult'
import { TruthMapView } from '../components/TruthMapView'
import { Choices } from '../components/ui/Choices'
import { ValueSlider } from '../components/ValueSlider'
import { fewestCoins } from '../engine/change/change'
import { compare } from '../engine/truth-map/truth-map'
import { AMOUNT, changeMap, claimedCoins, type ClaimId, CLAIMS, COIN_B, COIN_C, tillOf } from '../simulations/greedy/change-map'
import { formatShare } from '../utils/format'

const OPTIONS = CLAIMS.map(({ id, label }) => ({ value: id, label }))
const whole = ({ min, max }: typeof COIN_B, value: number) => Math.min(max - 0.5, Math.max(min + 0.5, Math.round(value)))

/** The Truth Map for paying with coins. Each point is one till and one amount. */
export function ChangeMapPage() {
  const [claim, setClaim] = useState<ClaimId>('largest')
  const [b, setB] = useState(COIN_B.start)
  const [c, setC] = useState(COIN_C.start)
  const [amount, setAmount] = useState(AMOUNT.start)
  const [rival, setRival] = useState(false)
  const map = useMemo(() => changeMap(claim, c, rival), [claim, c, rival])
  const till = tillOf(b, c, rival)
  const paid = claimedCoins(claim, till, amount)
  const best = fewestCoins(till, amount)!
  const { label } = CLAIMS.find(({ id }) => id === claim)!
  const plain = { unit: '', unitName: '', step: 1 }

  return (
    <main tabIndex={-1} className="pb-10 outline-none">
      <header className="on-bench bench-surface text-chalk">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">Where is your rule true?</h1>
          <p className="mt-2 max-w-2xl text-chalk-muted">
            The machine has a 1, a coin B and a coin C. Choose a rule, and the Truth Map tests it at {(COIN_B.count * AMOUNT.count).toLocaleString('en-US')} points, each with its
            own coin B and amount. Agreement here means it matches the reference method, not that it is proved.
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
            xAxis={{ ...COIN_B, title: COIN_B.name }}
            yAxis={{ ...AMOUNT, title: 'Amount to pay' }}
            summary={`Truth Map of the rule: ${label}. It holds at ${map.holds.toLocaleString('en-US')} of ${map.total.toLocaleString('en-US')} tested points, ${formatShare(map.holds, map.total)}.`}
            selected={{ x: b, y: amount }}
            onSelect={(point) => {
              setB(whole(COIN_B, point.x))
              setAmount(whole(AMOUNT, point.y))
            }}
          />
          <div className="sm:col-start-2 sm:row-start-2">
            <PointResult
              conditions={`coins of ${till.join(', ')}, paying ${amount}`}
              unit=""
              claim="rule"
              reference="Fewest"
              actual={best.length}
              prediction={{ value: paid.length, comparison: compare(paid.length, best.length, 0) }}
              tolerance={0}
            />
            <p className="text-[15px] text-muted">
              Yours: {paid.length > 8 ? `${paid.length} coins of ${paid[0]}` : paid.join(' + ')}. Best: {best.length > 8 ? `${best.length} coins` : best.join(' + ')}.
            </p>
          </div>
        </section>

        <section aria-label="Conditions" className="space-y-6 lg:col-start-1 lg:row-start-2">
          <ValueSlider label={COIN_B.name} {...plain} min={2} max={30} value={b} onChange={setB} />
          <ValueSlider label="Amount to pay" {...plain} min={1} max={40} value={amount} onChange={setAmount} />
          <ValueSlider label="Coin C, for the whole map" {...plain} {...COIN_C} value={c} onChange={setC} />
          <AlterationSwitch
            label="Add a coin just below C"
            note="Coins that divide each other are safe. One more coin, worth 1 less than C, breaks that and costs the rule some ground."
            checked={rival}
            onChange={setRival}
          />
        </section>
      </div>
    </main>
  )
}
