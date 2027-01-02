import type { ComponentProps, ReactNode } from 'react'
import { type Dial, DIALS } from '../../simulations/momentum/crashes'
import { Controls } from '../bench/Controls'
import { ValueSlider } from '../ValueSlider'
import { Track } from './Track'

interface Props extends Omit<ComponentProps<typeof Track>, 'children' | 'below'> {
  /** Sliders the student may move. */
  dials?: readonly Dial[]
  onDial?: (key: Dial, value: number) => void
  /** Leave out where there is nothing to run. */
  onLaunch?: () => void
  /** Controls of another kind, such as friction. */
  extra?: ReactNode
}

/** The track with its launch button and sliders. */
export function TrackBench({ dials = [], onDial, onLaunch, extra, ...track }: Props) {
  const shown = DIALS.filter(({ key }) => dials.includes(key))
  const { phase, crash } = track
  const moving = phase === 'moving'
  return (
    <Track {...track} below={(onLaunch ? 3.5 : 0) + (shown.length || extra ? 5.5 : 0)}>
      {onLaunch && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            disabled={moving}
            onClick={onLaunch}
            className="min-h-11 min-w-40 rounded-lg bg-volt px-6 py-2 font-bold text-bench shadow-[0_2px_0_#8a641a] transition-transform active:translate-y-0.5 disabled:bg-bench-line disabled:text-chalk disabled:shadow-none motion-reduce:transform-none"
          >
            {moving ? 'Running…' : phase === 'done' ? 'Run it again' : 'Launch the carts'}
          </button>
        </div>
      )}
      {shown.length > 0 && (
        <Controls columns={shown.length}>
          {shown.map(({ key, ...dial }) => (
            <ValueSlider key={key} {...dial} value={crash[key]} onChange={(value) => onDial?.(key, value)} disabled={moving} />
          ))}
        </Controls>
      )}
      {extra}
    </Track>
  )
}
