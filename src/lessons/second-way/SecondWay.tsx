import { type Dispatch, useEffect } from 'react'
import { LawNumber, NextOnMap, OnwardsBar } from '../../components/ending/Onwards'
import { LessonShell } from '../../components/lesson/LessonShell'
import { SceneBench } from '../../components/second-way/SceneBench'
import { Button } from '../../components/ui/Button'
import { Choices } from '../../components/ui/Choices'
import { Goal } from '../../components/ui/Goal'
import { Kind, Note } from '../../components/ui/Note'
import { ValueSlider } from '../../components/ValueSlider'
import { type ConceptId, conceptOf, nounOf } from '../../concepts/concepts'
import { linkTo } from '../../hooks/useRoute'
import { formatQuantity } from '../../utils/format'
import { saveFinished } from '../../utils/progress'
import { canContinue, FIND, GUESS, LOOK, TRY, type Way, WAY_STAGES, type WayAction, type WayState } from './way'

interface Props {
  concept: ConceptId
  way: Way
  state: WayState
  dispatch: Dispatch<WayAction>
}

const NEXT = ['Try it yourself', 'Make a prediction', 'Find the rule', '']

/** The same law as the lesson, reached through a different picture. */
export function SecondWay({ concept, way, state, dispatch }: Props) {
  const { stage, guess, outcome, job, settings, finished } = state
  useEffect(() => {
    if (finished) saveFinished(concept, 'second-way')
  }, [finished, concept])

  const scene = stage === LOOK ? way.wonder.scene : stage === GUESS ? way.jobs[job]!.scene : settings
  const hide = stage === LOOK && guess === null ? 'all' : stage === GUESS && outcome !== 'right' ? 'result' : false
  const Page = [Look, Try, Guess, Find][stage]!
  return (
    <LessonShell
      question={way.title}
      title={way.titles[stage]!}
      stages={WAY_STAGES}
      stage={stage}
      furthest={state.furthest}
      ready={canContinue(state)}
      next={NEXT[stage]!}
      onGo={(target) => dispatch({ type: 'go', stage: target })}
      bench={
        <SceneBench
          way={way}
          settings={scene}
          hide={hide}
          twin={stage === FIND && finished}
          onChange={stage === TRY || stage === FIND ? (key, value) => dispatch({ type: 'change', key, value }) : undefined}
        />
      }
    >
      <Page concept={concept} way={way} state={state} dispatch={dispatch} />
    </LessonShell>
  )
}

const numbered = (options: readonly string[]) => options.map((label, i) => ({ value: String(i), label }))

function Look({ way: { wonder }, state: { guess }, dispatch }: Props) {
  return (
    <>
      <p>{wonder.story}</p>
      <Choices
        legend={wonder.question}
        options={numbered(wonder.options)}
        value={guess === null ? null : String(guess)}
        onChange={(option) => dispatch({ type: 'guess', option: Number(option) })}
        disabled={guess !== null}
      />
      <Note>
        {guess !== null && (
          <p>
            {guess === wonder.right ? 'Good eye. ' : `You chose “${wonder.options[guess]}”. `}
            {wonder.answer}
          </p>
        )}
      </Note>
    </>
  )
}

function Try({ way: { explore }, state: { met } }: Props) {
  return (
    <>
      <p>{explore.intro}</p>
      <ul className="space-y-3">
        {explore.goals.map(({ text }, i) => (
          <Goal key={i} done={met[i]!}>
            {text}
          </Goal>
        ))}
      </ul>
    </>
  )
}

function Guess({ way, state: { job, answer, outcome }, dispatch }: Props) {
  const { result, jobs } = way
  const { scene, question, why } = jobs[job]!
  return (
    <>
      <p className="text-sm font-semibold text-muted">
        Prediction {job + 1} of {jobs.length}
      </p>
      <p>{question}</p>
      <ValueSlider
        label={result.name}
        unit={result.unit}
        unitName={result.unitName}
        min={0}
        max={result.max}
        step={result.step}
        value={answer}
        onChange={(value) => dispatch({ type: 'answer', value })}
        disabled={outcome === 'right'}
      />
      <div className="flex flex-wrap gap-2">
        {outcome !== 'right' ? (
          <Button variant="quiet" onClick={() => dispatch({ type: 'check' })}>
            Check my prediction
          </Button>
        ) : (
          job + 1 < jobs.length && <Button onClick={() => dispatch({ type: 'nextJob' })}>Next prediction</Button>
        )}
      </div>
      <Note>
        {outcome === 'right' ? (
          <p>
            <strong>Right.</strong> {why}
          </p>
        ) : (
          outcome && <p>Too {answer > result.of(scene) ? 'high' : 'low'}. Look at the drawing again and move the slider.</p>
        )}
      </Note>
    </>
  )
}

function Find({ concept, way, state: { claim, counter, finished }, dispatch }: Props) {
  const { claims, cases, result, describe } = way
  const figure = (value: number) => `${formatQuantity(Number(value.toPrecision(3)))}${result.unit && ` ${result.unit}`}`
  return (
    <>
      <p>Which of these rules fits everything you have seen? Pick one, and it is tried on {cases.length} different settings.</p>
      <Choices
        legend="The rule"
        hideLegend
        options={numbered(claims.map(({ text }) => text))}
        value={claim === null ? null : String(claim)}
        onChange={(index) => dispatch({ type: 'claim', index: Number(index) })}
      />
      <Note>
        {claim !== null &&
          (counter ? (
            <p>
              <strong>It fails here.</strong> With {describe(counter)}, this rule gives {figure(claims[claim]!.predict(counter))}, but the
              result is {figure(result.of(counter))}. The drawing shows that case.
            </p>
          ) : (
            <p>
              <strong>It fits all {cases.length}.</strong> That is good agreement, but not yet a proof. The reason is below.
            </p>
          ))}
      </Note>
      {finished && <Reveal concept={concept} way={way} onRestart={() => dispatch({ type: 'restart' })} />}
    </>
  )
}

function Reveal({ concept, way: { law, match, there = 'In the circuit', why, firstWay, limits }, onRestart }: Pick<Props, 'concept' | 'way'> & { onRestart: () => void }) {
  const puzzle = conceptOf(concept)
  return (
    <>
    <div className="animate-enter space-y-5 pb-2 motion-reduce:animate-none">
      <div className="space-y-3 border-t border-line pt-5">
        <LawNumber concept={concept} />
        <h3 className="text-[1.75rem] leading-tight font-extrabold tracking-tight">You found {puzzle.law}</h3>
        <Kind>{law.kind}</Kind>
        <div className="plate text-center">{law.plate}</div>
        <p>{law.reached}</p>
      </div>
      <table className="w-full text-left text-[15px] leading-snug">
        <caption className="mb-1 text-left text-xl font-semibold">One idea, two pictures</caption>
        <thead>
          <tr className="border-b-2 border-petrol">
            <th scope="col" className="w-1/2 py-2 pr-3">
              Here
            </th>
            <th scope="col" className="py-2">
              {there}
            </th>
          </tr>
        </thead>
        <tbody>
          {match.map(([here, there]) => (
            <tr key={here} className="border-b border-line align-top">
              <td className="py-2 pr-3">{here}</td>
              <td className="py-2">{there}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <section className="space-y-2">
        <h3 className="text-xl font-semibold">Why it works</h3>
        {why}
      </section>
      <section className="space-y-2">
        <h3 className="text-xl font-semibold">Where this picture stops</h3>
        {limits}
      </section>
      <section className="space-y-3">
        <h3 className="text-xl font-semibold">The first way</h3>
        <p>{firstWay} If both make sense to you, you know this {nounOf(concept)} from two sides.</p>
        <div className="flex flex-wrap gap-2">
          <a href={linkTo(concept, 'lesson')} className="flex min-h-11 items-center rounded-lg bg-petrol px-5 py-2 font-bold text-white shadow-[0_2px_0_#06262b] hover:bg-petrol-bright">
            Open “{puzzle.title}”
          </a>
          <Button variant="quiet" onClick={onRestart}>
            Start this again
          </Button>
        </div>
      </section>
      <NextOnMap concept={concept} />
    </div>
    <OnwardsBar concept={concept} />
    </>
  )
}
