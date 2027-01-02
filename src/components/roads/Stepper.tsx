import { Controls } from '../bench/Controls'
import { ValueSlider } from '../ValueSlider'

const STEP = 'grid size-11 shrink-0 place-items-center rounded-lg border border-bench-line text-xl text-chalk hover:border-volt disabled:opacity-40'

/** Steps through the method, forwards and backwards. */
export function Stepper({ at, last, onStep }: { at: number; last: number; onStep: (step: number) => void }) {
  return (
    <Controls>
      <div className="mx-auto flex w-full max-w-lg items-center gap-3">
        <button type="button" aria-label="One step back" disabled={at <= 0} onClick={() => onStep(at - 1)} className={STEP}>
          <span aria-hidden="true">←</span>
        </button>
        <div className="grow">
          <ValueSlider label="Towns locked" unit={`of ${last}`} unitName={`of ${last}`} min={0} max={last} step={1} value={at} onChange={onStep} />
        </div>
        <button type="button" aria-label="One step on" disabled={at >= last} onClick={() => onStep(at + 1)} className={STEP}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </Controls>
  )
}
