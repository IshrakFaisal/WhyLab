import { useState } from 'react'
import { ledgers } from '../components/track/Ledger'
import { LiveTotal } from '../components/track/Symbols'
import { type Phase } from '../components/track/Track'
import { TrackBench } from '../components/track/TrackBench'
import { CrashTable } from '../components/track/CrashTable'
import { Button } from '../components/ui/Button'
import { LabLayout } from '../components/ui/LabLayout'
import { ValueSlider } from '../components/ValueSlider'
import { type Crash, energyOf, momentumOf } from '../engine/mechanics/collision'
import { crashEngine, type Dial, OPENING, RUB_SECONDS, speedsAfter } from '../simulations/momentum/crashes'
import { formatReading } from '../utils/format'
import { knowsLawOf } from '../utils/progress'

const MAX_LOG = 8

/** Every mass, speed and bumper free, with friction to spoil it. The totals appear once the student has found the law. */
export function MomentumLab() {
  const [crash, setCrash] = useState<Crash>({ m1: 2, m2: 1, v1: 2, v2: -1, e: 0.5 })
  const [friction, setFriction] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [log, setLog] = useState<Crash[]>([])
  const [seed, setSeed] = useState(1)
  const [knows] = useState(() => knowsLawOf('momentum'))

  const after = speedsAfter(crash, friction)
  const done = phase === 'done'
  const moving = phase === 'moving'
  const open = (next: Crash) => {
    setCrash(next)
    setPhase('ready')
  }
  const settle = () => {
    setPhase('done')
    // The log is for clean crashes, so its rows can be compared.
    if (!friction) setLog((old) => (old.some((row) => JSON.stringify(row) === JSON.stringify(crash)) ? old : [...old, crash].slice(-MAX_LOG)))
  }

  return (
    <LabLayout
      bench={
        <TrackBench
          crash={crash}
          phase={phase}
          friction={friction}
          onSettle={settle}
          onLaunch={() => setPhase('moving')}
          dials={['m1', 'm2', 'v1', 'v2', 'e']}
          onDial={(key: Dial, value) => open({ ...crash, [key]: value })}
          foot={knows ? ledgers({ crash, after: done ? after : crash, name: 'Momentum', energy: true, friction: friction > 0 && done }) : undefined}
        />
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Set up any crash you like and launch it. A minus sign means moving left.</p>
        </div>

        <div aria-live="polite">
          {done ? (
            <div className="space-y-3">
              <p className="rounded-lg bg-petrol/10 px-4 py-3">
                {friction ? `${RUB_SECONDS} s after the crash, cart` : 'Cart'} 1 moves at <strong>{formatReading(after.v1)} m/s</strong> and cart 2 at <strong>{formatReading(after.v2)} m/s</strong>.
              </p>
              {knows && (
                <>
                  {!friction && (
                    <div className="plate">
                      <LiveTotal crash={crash} after={after} />
                    </div>
                  )}
                  <p>
                    {friction
                      ? `The carts’ momentum went from ${formatReading(momentumOf(crash, crash))} to ${formatReading(momentumOf(crash, after))} kg·m/s. The ground took up the difference.`
                      : `Kinetic energy went from ${formatReading(energyOf(crash, crash))} to ${formatReading(energyOf(crash, after))} J.`}
                  </p>
                </>
              )}
            </div>
          ) : (
            <p className="rounded-lg bg-petrol/10 px-4 py-3">{moving ? 'Running…' : 'Ready. Launch the carts when you are.'}</p>
          )}
        </div>

        <section aria-label="Track" className="space-y-2">
          <h2 className="text-xl font-semibold">Track</h2>
          <ValueSlider
            label="Friction coefficient"
            unit=""
            unitName=""
            min={0}
            max={0.4}
            step={0.05}
            value={friction}
            disabled={moving}
            onChange={(value) => {
              setFriction(value)
              setPhase('ready')
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="quiet"
              disabled={moving}
              onClick={() => {
                open(crashEngine.generate(seed))
                setSeed(seed + 1)
              }}
            >
              Surprise me
            </Button>
            <Button variant="quiet" disabled={moving} onClick={() => open(OPENING)}>
              First crash
            </Button>
          </div>
        </section>

        {log.length > 0 && (
          <section aria-label="Crash log" className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Crash log</h2>
              <Button variant="quiet" onClick={() => setLog([])}>
                Clear
              </Button>
            </div>
            <CrashTable crashes={log} />
          </section>
        )}

        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this track assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>The carts move along one straight line and never tip or spin.</li>
            <li>The crash itself takes no time. Real carts touch for a few thousandths of a second.</li>
            <li>Bounciness is the speed at which the carts separate, divided by the speed at which they met. Real bumpers change a little with speed.</li>
            <li>Without friction, nothing outside pushes along the track. With it, friction acts only after the crash, so the speeds you set are the speeds they meet at. Gravity is 9.81 m/s².</li>
            <li>Crashes with friction are left out of the log.</li>
          </ul>
        </details>
        <p>
          Think you have a total that never changes?{' '}
          <a href="#/momentum/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
