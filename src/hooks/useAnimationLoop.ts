import { useEffect, useRef } from 'react'

/** Calls `draw` every frame with the seconds since the last one. Long gaps are cut short. */
export function useAnimationLoop(draw: (seconds: number) => void, running: boolean) {
  const latest = useRef(draw)
  useEffect(() => {
    latest.current = draw
  })

  useEffect(() => {
    if (!running) return
    let previous = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      latest.current(Math.min(0.05, Math.max(0, now - previous) / 1000))
      previous = now
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [running])
}
