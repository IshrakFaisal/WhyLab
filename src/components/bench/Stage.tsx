import type { ReactNode } from 'react'
import type { BenchLayout, Point } from './geometry'

interface StageProps {
  /** `action` is the top left corner of the pause button. Without it, the button sits inside the top right of the circuit. */
  layout: Pick<BenchLayout, 'width' | 'height' | 'strip' | 'topWire' | 'rightWire'> & { action?: Point }
  label: string
  /** Fills the magnified strip. Leave out for scenes without one. */
  canvas?: ReactNode
  action?: ReactNode
  caption?: ReactNode
  /** Room to leave under the drawing for controls, in rem. */
  below?: number
  children: ReactNode
}

/** Holds a drawing at a fixed shape, as large as the space allows, with the canvas lined up over it. */
export function Stage({ layout, label, canvas, action, caption, below = 0, children }: StageProps) {
  const { width, height, strip, topWire, rightWire } = layout
  const across = (length: number) => `${(100 * length) / width}%`
  const down = (length: number) => `${(100 * length) / height}%`
  return (
    <div className="on-bench mx-auto w-full" style={{ maxWidth: `max(20rem, calc((100dvh - ${8.5 + below}rem) * ${width / height}))` }}>
      <div className="relative w-full" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} className="absolute inset-0 size-full font-sans">
          {children}
        </svg>
        {canvas && (
          <div
            className="pointer-events-none absolute overflow-hidden rounded-xl"
            style={{ left: across(strip.x), top: down(strip.y), width: across(strip.width), height: down(strip.height) }}
          >
            {canvas}
          </div>
        )}
        {action && (
          <div
            className="absolute"
            style={
              layout.action
                ? { top: down(layout.action.y), left: across(layout.action.x) }
                : { top: down(topWire + 12), right: across(width - rightWire + 12) }
            }
          >
            {action}
          </div>
        )}
      </div>
      {caption && (
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-sm text-chalk-muted md:px-[4%]">{caption}</p>
      )}
    </div>
  )
}

export function MotionButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? 'Play animation' : 'Pause animation'}
      className="grid size-11 place-items-center rounded-full text-chalk-muted transition-colors hover:text-chalk"
    >
      <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden="true">
        {paused ? <path d="M4 2l10 6-10 6z" /> : <path d="M3 2h4v12H3zM9 2h4v12H9z" />}
      </svg>
    </button>
  )
}
