import type { ComponentProps, ReactNode } from 'react'
import { runFrom } from '../../simulations/newton-raphson/curves'
import { Controls } from '../bench/Controls'
import { ValueSlider } from '../ValueSlider'
import { Curve } from './Curve'

export const STARTS = { min: -3, max: 3, step: 0.1 }

interface Props extends Omit<ComponentProps<typeof Curve>, 'children' | 'below' | 'range'> {
  /** Leave out where there is no line to follow. */
  onFollow?: () => void
  onBack?: () => void
  /** The student has asked for a line that never lands. */
  stuck?: boolean
  starts?: typeof STARTS
  /** Lets the curve be lifted and lowered. */
  lift?: { min: number; max: number; step: number; onChange: (c: number) => void }
  /** Controls of another kind, such as a zoom. */
  extra?: ReactNode
}

/** What the button says once there is no next line. */
const END = { arrived: 'It has arrived', repeats: 'Going round for ever', flat: 'It never comes down', 'runs-away': 'Running away', 'gave-up': '50 lines, no crossing' }

const KEY = 'min-h-11 rounded-lg px-5 py-2 font-bold transition-transform active:translate-y-0.5 motion-reduce:transform-none'

/** The curve with its buttons and sliders. */
export function CurveBench({ onFollow, onBack, stuck = false, starts = STARTS, lift, extra, ...curve }: Props) {
  const { at, rounds, onStart } = curve
  const { guesses, outcome } = runFrom(at)
  const over = rounds >= guesses.length - 1 && (outcome !== 'flat' || stuck || rounds > 0)
  const sliders = Number(Boolean(onStart)) + Number(Boolean(lift))
  return (
    <Curve {...curve} range={starts} below={(onFollow ? 3.5 : 0) + (sliders || extra ? 5.5 : 0)}>
      {onFollow && (
        <div className="mt-2 flex justify-center gap-3">
          {onBack && (
            <button type="button" aria-label="Take back the last line" disabled={rounds === 0} onClick={onBack} className={`${KEY} border border-bench-line text-chalk hover:border-volt disabled:opacity-40`}>
              <span aria-hidden="true">←</span>
            </button>
          )}
          <button type="button" disabled={over} onClick={onFollow} className={`${KEY} min-w-44 bg-volt text-bench shadow-[0_2px_0_#8a641a] disabled:bg-bench-line disabled:text-chalk disabled:shadow-none`}>
            {over ? END[outcome] : 'Follow the line'}
          </button>
        </div>
      )}
      {sliders > 0 && (
        <Controls columns={sliders}>
          {onStart && (
            <div className={sliders === 1 ? 'mx-auto w-full max-w-md' : ''}>
              <ValueSlider label="Start" unit="" unitName="" {...starts} value={at.start} onChange={onStart} />
            </div>
          )}
          {lift && <ValueSlider label="c" unit="" unitName="" min={lift.min} max={lift.max} step={lift.step} value={at.spec.c} onChange={lift.onChange} />}
        </Controls>
      )}
      {extra}
    </Curve>
  )
}
