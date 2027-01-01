import { useMemo, useState } from 'react'
import { FormulaInput } from './components/FormulaInput'
import { HeatingSwitch } from './components/HeatingSwitch'
import { MapSummary } from './components/MapSummary'
import { PointResult, type Prediction } from './components/PointResult'
import { TruthMapView } from './components/TruthMapView'
import { ValueSlider } from './components/ValueSlider'
import type { FormulaNode } from './engine/expression-parser/ast'
import { evaluate, type EvaluationProblem } from './engine/expression-parser/evaluate'
import { parseFormula } from './engine/expression-parser/parse'
import { compare } from './engine/truth-map/truth-map'
import { CURRENT, modelVoltage, RESISTANCE } from './simulations/ohms-law/model'
import { CURRENT_AXIS, ohmsLawTruthMap, RESISTANCE_AXIS, TOLERANCE } from './simulations/ohms-law/ohms-law-map'
import { formatShare } from './utils/format'

const VARIABLES = ['I', 'R']
const STEP = 0.1

const X_AXIS = { ...RESISTANCE_AXIS, title: 'Resistance R (Ω)', ticks: [1, 5, 10, 15, 20] }
const Y_AXIS = { ...CURRENT_AXIS, title: 'Current I (A)', ticks: [0.1, 1, 2, 3, 4, 5] }

const PROBLEMS: Record<EvaluationProblem, string> = {
  'division-by-zero': 'your formula divides by zero',
  'not-real': 'your formula takes a root of a negative number',
  'too-large': 'your formula gives a number that is too large',
  'unknown-variable': 'your formula uses an unknown variable',
}

export function App() {
  const [source, setSource] = useState('10*I')
  const [resistance, setResistance] = useState(10)
  const [current, setCurrent] = useState(1)
  const [heating, setHeating] = useState(false)

  const parsed = useMemo(() => parseFormula(source, VARIABLES), [source])
  const map = useMemo(() => (parsed.ok ? ohmsLawTruthMap(parsed.node, heating) : null), [parsed, heating])

  let error: string | null = null
  if (!parsed.ok) error = parsed.error
  else if (map?.problem && map.undefinedCount === map.total) {
    error = `At every point, ${PROBLEMS[map.problem]}. Change it to see a map.`
  }

  const shownMap = error === null ? map : null
  const actual = modelVoltage(current, resistance, heating)

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="max-w-2xl">
        <p className="font-semibold text-holds-ink">WhyLab</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">Where is your formula true?</h1>
        <p className="mt-2 text-muted">
          Write a formula for the voltage across a resistor. The Truth Map tests it at 11,200 combinations of
          resistance and current.
        </p>
      </header>

      {/* The result sits next to the sliders on phones and above the map on wider screens,
          so students see it change while dragging. */}
      <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-label="Formula">
          <FormulaInput value={source} error={error} onChange={setSource} />
        </section>

        <section
          aria-labelledby="map-title"
          className="grid min-w-0 content-start gap-5 sm:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 id="map-title" className="text-lg font-semibold sm:col-span-2">
            Truth Map
          </h2>
          {shownMap && <MapSummary map={shownMap} tolerancePercent={100 * TOLERANCE} />}
          {shownMap ? (
            <TruthMapView
              map={shownMap}
              xAxis={X_AXIS}
              yAxis={Y_AXIS}
              summary={`Truth Map of V = ${source.trim()}. It holds at ${shownMap.holds.toLocaleString('en-US')} of ${shownMap.total.toLocaleString('en-US')} tested points, ${formatShare(shownMap.holds, shownMap.total)}.`}
              selected={{ x: resistance, y: current }}
              onSelect={(point) => {
                setResistance(toSliderStep(point.x))
                setCurrent(toSliderStep(point.y))
              }}
            />
          ) : (
            <p className="border border-dashed border-muted px-4 py-16 text-center text-muted sm:col-span-2 sm:row-start-3">
              The map appears when your formula can be calculated.
            </p>
          )}
          <PointResult
            resistance={resistance}
            current={current}
            modelVoltage={actual}
            prediction={predict(parsed.ok ? parsed.node : null, current, resistance, actual)}
            tolerance={TOLERANCE}
          />
        </section>

        <section aria-label="Conditions" className="space-y-6 lg:col-start-1 lg:row-start-2">
          <ValueSlider
            label="Resistance R"
            unit="Ω"
            unitName="ohms"
            {...RESISTANCE}
            step={STEP}
            value={resistance}
            onChange={setResistance}
          />
          <ValueSlider
            label="Current I"
            unit="A"
            unitName="amperes"
            {...CURRENT}
            step={STEP}
            value={current}
            onChange={setCurrent}
          />
          <HeatingSwitch checked={heating} onChange={setHeating} />
        </section>
      </div>
    </main>
  )
}

function predict(formula: FormulaNode | null, I: number, R: number, actual: number): Prediction {
  if (!formula) return { problem: 'fix your formula to compare it' }
  const result = evaluate(formula, { I, R })
  if (!result.ok) return { problem: PROBLEMS[result.problem] }
  return { value: result.value, comparison: compare(result.value, actual, TOLERANCE) }
}

function toSliderStep(value: number): number {
  return Number(value.toFixed(1))
}
