import type { ReactNode } from 'react'

/** One thing to achieve on the bench, ticked when it happens. */
export function Goal({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <svg viewBox="0 0 20 20" className={`mt-0.5 size-5.5 shrink-0 ${done ? 'animate-pop motion-reduce:animate-none' : ''}`} aria-hidden="true">
        <circle cx="10" cy="10" r="8.5" className={done ? 'fill-ohm-ink stroke-ohm-ink' : 'fill-none stroke-muted'} strokeWidth="1.5" />
        {done && <path d="M6 10.4l2.8 2.8L14.2 7.4" className="fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      <span className={done ? 'text-muted' : ''}>
        {children}
        <span className="sr-only">{done ? ' (done)' : ' (not done yet)'}</span>
      </span>
    </li>
  )
}
