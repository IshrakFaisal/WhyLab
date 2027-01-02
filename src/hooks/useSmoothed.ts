import { useEffect, useRef, useState } from 'react'

const SETTLE_MS = 80

/** Follows a value smoothly, so needles and sliders glide. Only for drawing: readouts use the true value. */
export function useSmoothed(target: number, instant: boolean): number {
  const [shown, setShown] = useState(target)
  const latest = useRef(target)

  useEffect(() => {
    if (instant) {
      latest.current = target
      return
    }
    let frame = 0
    let previous = performance.now()
    const step = (now: number) => {
      const elapsed = Math.max(0, now - previous)
      previous = now
      const next = latest.current + (target - latest.current) * (1 - Math.exp(-elapsed / SETTLE_MS))
      const settled = Math.abs(target - next) < 0.002
      latest.current = settled ? target : next
      setShown(latest.current)
      if (!settled) frame = requestAnimationFrame(step)
    }
    if (latest.current !== target) frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, instant])

  return instant ? target : shown
}
