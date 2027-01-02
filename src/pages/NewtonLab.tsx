import { useState } from 'react'
import { CurveBench, STARTS } from '../components/curve/CurveBench'
import { GapPlot } from '../components/curve/GapPlot'
import { LiveStep } from '../components/curve/Symbols'
import { Button } from '../components/ui/Button'
import { Choices } from '../components/ui/Choices'
import { LabLayout } from '../components/ui/LabLayout'
import { MAX_ROUNDS } from '../engine/numerical-methods/newton'
import { allFollowed, backed, benchAt, type BenchState, followed, gapsOf, guessOf } from '../simulations/newton-raphson/bench'
import { type CurveKind, CURVES, formulaOf, LOOPING, newtonEngine, ROOT_TWO, runFrom } from '../simulations/newton-raphson/curves'
import { lineAt } from '../simulations/newton-raphson/lines'
import { formatQuantity, formatReading } from '../utils/format'
import { knowsLawOf } from '../utils/progress'

const KINDS: { value: CurveKind; label: string }[] = [
  { value: 'square', label: 'x² − c' },
  { value: 'cubic', label: 'x³ − 2x + c' },
  { value: 'bend', label: 'arctan x' },
  { value: 'upright', label: '∛x' },
]
const FIRST_C: Record<CurveKind, number> = { square: ROOT_TWO.c, cubic: LOOPING.c, bend: 0, upright: 0 }

/** Every curve and every start. The formula appears once the student has found it. */
export function NewtonLab() {
  const [bench, setBench] = useState<BenchState>(() => benchAt({ spec: LOOPING, start: -2.5 }))
  const [seed, setSeed] = useState(1)
  const [knows] = useState(() => knowsLawOf('newton-raphson'))
  const { spec, start, rounds } = bench
  const { guesses, outcome, cycle } = runFrom(bench)
  const over = rounds >= guesses.length - 1
  const dial = CURVES[spec.kind].c
  const rows = guesses.slice(0, rounds + 1)
  const ending = {
    arrived: `Arrived at ${formatReading(guessOf(bench))} after ${rounds} ${rounds === 1 ? 'line' : 'lines'}.`,
    flat: 'The curve is level here. The line never comes down, so there is no next guess.',
    repeats: `It repeats ${cycle?.map((x) => formatReading(x)).join(', ')} for ever.`,
    'runs-away': 'Each guess is further out than the last. It is running away.',
    'gave-up': `No crossing after ${MAX_ROUNDS} lines, so the lab stopped.`,
  }[outcome]

  return (
    <LabLayout
      bench={
        <CurveBench
          at={bench}
          rounds={rounds}
          stuck={bench.stuck}
          counter
          starts={spec.kind === 'bend' || spec.kind === 'upright' ? { min: -4, max: 4, step: 0.1 } : STARTS}
          onFollow={() => setBench(followed)}
          onBack={() => setBench(backed)}
          onStart={(value) => setBench(benchAt({ spec, start: value }))}
          lift={dial && { ...dial, onChange: (c) => setBench(benchAt({ spec: { ...spec, c }, start })) }}
        />
      }
    >
      <div className="space-y-6 text-[17px] leading-relaxed">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight">Free lab</h1>
          <p className="mt-2">Choose a curve and a start, and see where the lines lead.</p>
        </div>

        <Choices legend="Curve" layout="grid grid-cols-2 gap-2" options={KINDS} value={spec.kind} onChange={(kind) => setBench(benchAt({ spec: { kind, c: FIRST_C[kind] }, start: Math.max(-3, Math.min(3, start)) }))} />
        <div className="flex flex-wrap gap-2">
          <Button variant="quiet" disabled={over} onClick={() => setBench(allFollowed)}>
            Follow them all
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              setBench(benchAt(newtonEngine.generate(seed)))
              setSeed(seed + 1)
            }}
          >
            Surprise me
          </Button>
        </div>

        <div aria-live="polite">
          <p className="rounded-lg bg-petrol/10 px-4 py-3">{over ? ending : `${formulaOf(spec)}, from ${formatQuantity(start)}. ${rounds} ${rounds === 1 ? 'line' : 'lines'} so far.`}</p>
        </div>
        {knows && (
          <div className="plate">
            <LiveStep line={lineAt({ spec, start: guessOf(bench) })} />
          </div>
        )}

        {rounds > 0 && (
          <section aria-label="Guesses" className="space-y-3">
            <h2 className="text-xl font-semibold">Guesses</h2>
            <GapPlot gaps={gapsOf(bench)} />
            <ol className="max-h-64 overflow-y-auto font-mono text-[15px]" tabIndex={0} aria-label="Every guess">
              {rows.map((guess, i) => (
                <li key={i} className="flex justify-between border-b border-line py-1">
                  <span className="text-muted">{i}</span>
                  {Math.abs(guess) < 1000 ? guess.toFixed(12).replace('-', '−') : formatQuantity(guess)}
                </li>
              ))}
            </ol>
          </section>
        )}

        <details className="border-y border-line py-3 text-[15px]">
          <summary className="min-h-8 cursor-pointer font-semibold">What this lab assumes</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Slopes come from exact formulas, not from measuring the picture.</li>
            <li>It has arrived when a line moves the guess by less than about one part in a million million. Smaller steps are rounding inside the computer.</li>
            <li>It repeats when a guess comes back to within a thousand-millionth of an earlier one.</li>
            <li>It stops after {MAX_ROUNDS} lines, or once a guess passes one million.</li>
            <li>The crossings on the counter and the graph come from a second method that halves gaps, so the two check each other.</li>
          </ul>
        </details>
        <p>
          Does every start get there?{' '}
          <a href="#/newton-raphson/truth-map" className="font-semibold underline underline-offset-4">
            Test it on the Truth Map
          </a>
          .
        </p>
      </div>
    </LabLayout>
  )
}
