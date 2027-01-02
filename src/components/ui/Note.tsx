import type { ReactNode } from 'react'

/** Feedback that appears when something happens. Read out by screen readers. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <div aria-live="polite">
      {children && <div className="animate-enter rounded-lg bg-petrol/10 px-4 py-3 motion-reduce:animate-none">{children}</div>}
    </div>
  )
}

/** Names the kind of statement: measured law, definition, result. */
export function Kind({ children }: { children: ReactNode }) {
  return <span className="text-sm font-bold text-petrol">{children}</span>
}
