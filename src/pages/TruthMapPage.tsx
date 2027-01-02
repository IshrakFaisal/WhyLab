import { useMemo, useState } from 'react'
import { AlterationSwitch } from '../components/AlterationSwitch'
import { FormulaInput } from '../components/FormulaInput'
import { MapSummary } from '../components/MapSummary'
import { PointResult, type Prediction } from '../components/PointResult'
import { TruthMapView } from '../components/TruthMapView'
import { Note } from '../components/ui/Note'
import { ValueSlider } from '../components/ValueSlider'
import type { EvaluationProblem } from '../engine/expression-parser/evaluate'
import { parseFormula } from '../engine/expression-parser/parse'
import { mapOf, type MapSubject, type SubjectAxis, testAt } from '../engine/truth-map/subject'
import { compare } from '../engine/truth-map/truth-map'
import { formatQuantity, formatShare } from '../utils/format'

const stepOf = ({ step = 0.1 }: SubjectAxis) => step

const PROBLEMS: Record<EvaluationProblem, string> = {
  'division-by-zero': 'your formula divides by zero',
  'not-real': 'your formula takes a root of a negative number',
  'too-large': 'your formula gives a number that is too large',
  'unknown-variable': 'your formula uses an unknown variable',
}

/** An optional tool for testing any formula against thousands of conditions. */
export function TruthMapPage({ subject }: { subject: MapSubject }) {
  const { target, variables, example, tolerance, alteration } = subject
  const [source, setSource] = useState(example)
  const [x, setX] = useState(subject.x.start)
  const [y, setY] = useState(subject.y.start)
  const [altered, setAltered] = useState(false)

  const parsed = useMemo(() => parseFormula(source, variables, { target: target.symbol, example }), [source, variables, target, example])
  const map = useMemo(() => (parsed.ok ? mapOf(subject, parsed.node, altered) : null), [parsed, subject, altered])

  let error: string | null = null
  if (!parsed.ok) error = parsed.error
  else if (map?.problem && map.undefinedCount === map.total) {
    error = `At every point, ${PROBLEMS[map.problem]}. Change it to see a map.`
  }

  const shownMap = error === null ? map : null
  const point = parsed.ok ? testAt(subject, parsed.node, x, y, altered) : null
  const remark = parsed.ok ? subject.remark?.(parsed.node) : null
  // A subject's own model still has an answer while the formula is being fixed.
  const actual = point?.actual ?? subject.model?.(x, y, altered) ?? NaN
  const conditions = subject.describe?.(x, y) ?? `${formatQuantity(x)} ${subject.x.unit} and ${formatQuantity(y)} ${subject.y.unit}`

  return (
    <main tabIndex={-1} className="pb-10 outline-none">
      <header className="on-bench bench-surface text-chalk">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">{subject.title ?? 'Where is your formula true?'}</h1>
          <p className="mt-2 max-w-2xl text-chalk-muted">
            {subject.intro} Agreement here means it matches the model, not that it is proved.
          </p>
        </div>
      </header>

      {/* The result sits next to the sliders on phones and above the map on wider screens,
          so students see it change while dragging. */}
      <div className="mx-auto mt-8 grid max-w-6xl gap-x-12 px-4 sm:px-8 gap-y-6 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-label="Formula">
          <FormulaInput longest={subject.example.length} target={target} hint={subject.hint} value={source} error={error} onChange={setSource} lowerCase={variables.every((name) => name === name.toLowerCase())} />
          <Note>{remark && <p>{remark}</p>}</Note>
        </section>

        <section
          aria-labelledby="map-title"
          className="grid min-w-0 content-start gap-5 sm:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 id="map-title" className="text-xl font-extrabold tracking-tight sm:col-span-2">
            Truth Map
          </h2>
          {shownMap && <MapSummary map={shownMap} tolerancePercent={100 * tolerance} />}
          {shownMap ? (
            <TruthMapView
              map={shownMap}
              xAxis={labelled(subject.x)}
              yAxis={labelled(subject.y)}
              summary={`Truth Map of ${target.symbol} = ${source.trim()}. It holds at ${shownMap.holds.toLocaleString('en-US')} of ${shownMap.total.toLocaleString('en-US')} tested points, ${formatShare(shownMap.holds, shownMap.total)}.`}
              selected={{ x, y }}
              onSelect={(point) => {
                setX(toSliderStep(subject.x, point.x))
                setY(toSliderStep(subject.y, point.y))
              }}
            />
          ) : (
            <p className="border border-dashed border-muted px-4 py-16 text-center text-muted sm:col-span-2 sm:row-start-3">
              The map appears when your formula can be calculated.
            </p>
          )}
          <PointResult
            conditions={conditions}
            unit={target.unit}
            actual={actual}
            prediction={predict(point, tolerance)}
            tolerance={tolerance}
            {...(subject.after && { claimed: 'Total after', reference: 'Total before' })}
          />
        </section>

        <section aria-label="Conditions" className="space-y-6 lg:col-start-1 lg:row-start-2">
          <AxisSlider axis={subject.x} value={x} onChange={setX} />
          <AxisSlider axis={subject.y} value={y} onChange={setY} />
          {alteration && <AlterationSwitch {...alteration} checked={altered} onChange={setAltered} />}
        </section>
      </div>
    </main>
  )
}

function AxisSlider({ axis, value, onChange }: { axis: SubjectAxis; value: number; onChange: (value: number) => void }) {
  const { name, unit, unitName, min, max } = axis
  return <ValueSlider label={name} unit={unit} unitName={unitName} min={min} max={max} step={stepOf(axis)} value={value} onChange={onChange} />
}

const labelled = (axis: SubjectAxis) => ({ ...axis, title: axis.unit ? `${axis.name} (${axis.unit})` : axis.name })

function predict(point: ReturnType<typeof testAt> | null, tolerance: number): Prediction {
  if (!point) return { problem: 'fix your formula to compare it' }
  const { claim, actual } = point
  if (!claim.ok) return { problem: PROBLEMS[claim.problem] }
  return { value: claim.value, comparison: compare(claim.value, actual, tolerance) }
}

/** The nearest value the slider can show. */
function toSliderStep(axis: SubjectAxis, value: number): number {
  const step = stepOf(axis)
  return Number((Math.round(value / step) * step).toFixed(4))
}
