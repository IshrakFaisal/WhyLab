import type { ReactNode } from 'react'

const COLUMNS: Record<number, string> = { 2: 'grid-cols-2', 3: 'sm:grid-cols-3', 4: 'grid-cols-2 md:grid-cols-4', 5: 'grid-cols-2 md:grid-cols-5' }

/** Sliders under a drawing, in the bench's own colours. */
export function Controls({ columns = 1, children }: { columns?: number; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label="Controls"
      className={`mx-auto mt-2 grid max-w-4xl items-end gap-y-1 px-2 text-[15px] leading-snug text-chalk [--color-line:var(--color-bench-line)] [--color-muted:var(--color-chalk-muted)] [--color-petrol:var(--color-volt)] ${columns > 4 ? 'gap-x-4' : 'gap-x-6'} ${COLUMNS[columns] ?? ''}`}
    >
      {children}
    </div>
  )
}
