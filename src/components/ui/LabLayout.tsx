import type { ReactNode } from 'react'

/** The bench takes most of the screen. The notebook lies on it like a sheet of paper, beside the circuit or below it on phones. */
export function LabLayout({ bench, children }: { bench: ReactNode; children: ReactNode }) {
  return (
    <div className="bench-surface lg:grid lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,1fr)_25.5rem]">
      <section aria-label="Experiment" className="px-2 pt-2 pb-5 md:px-6 md:py-5 lg:py-0">
        <div className="w-full lg:sticky lg:top-14 lg:flex lg:min-h-[calc(100dvh-3.5rem)] lg:flex-col lg:justify-center lg:py-4">{bench}</div>
      </section>
      <section
        aria-label="Notebook"
        className="flex flex-col rounded-t-2xl bg-page px-4 py-6 shadow-[0_0_40px_rgb(0_0_0/0.45)] md:px-10 lg:rounded-none lg:rounded-l-2xl lg:px-7"
      >
        {children}
      </section>
    </div>
  )
}
