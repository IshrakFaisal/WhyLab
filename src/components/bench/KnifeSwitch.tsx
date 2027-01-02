import type { KeyboardEvent } from 'react'

interface Props {
  start: number
  end: number
  y: number
  closed: boolean
  scale: number
  /** Leave out to lock the switch. */
  onToggle?: () => void
  hint?: boolean
  name?: string
}

export function KnifeSwitch({ start, end, y, closed, scale, onToggle, hint = false, name = 'Switch' }: Props) {
  function pressKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onToggle?.()
  }
  const pad = 14 * scale
  return (
    <g
      data-part="switch"
      role="switch"
      aria-checked={closed}
      aria-label={name}
      aria-disabled={!onToggle}
      tabIndex={onToggle ? 0 : undefined}
      onClick={onToggle}
      onKeyDown={onToggle && pressKey}
      className={onToggle ? 'cursor-pointer select-none' : undefined}
    >
      <rect x={start - pad} y={y - 62 * scale} width={end - start + pad * 2} height={100 * scale} fill="transparent" />
      <rect x={start - pad / 2} y={y - 11 * scale} width={end - start + pad} height={24 * scale} rx={5 * scale} fill="#07171a" stroke="#3b5a5e" strokeWidth={1.5 * scale} />
      <g
        className="transition-transform duration-300 ease-settle motion-reduce:transition-none"
        style={{ transform: `rotate(${closed ? 0 : -32}deg)`, transformOrigin: `${start}px ${y}px` }}
      >
        <line x1={start} y1={y} x2={end} y2={y} stroke="#dca65c" strokeWidth={8 * scale} strokeLinecap="round" />
        <rect x={end - 34 * scale} y={y - 34 * scale} width={14 * scale} height={34 * scale} rx={5 * scale} fill={onToggle ? 'var(--color-ember)' : '#9db0b1'} />
        <rect x={end - 31 * scale} y={y - 31 * scale} width={3 * scale} height={24 * scale} rx={1.5 * scale} fill="#fff" opacity={0.45} />
      </g>
      <circle cx={start} cy={y} r={9 * scale} fill="url(#m-brass)" />
      <circle
        cx={end}
        cy={y}
        r={9 * scale}
        fill="url(#m-brass)"
        className={hint && !closed ? 'animate-nudge motion-reduce:animate-none' : ''}
      />
      <text
        x={(start + end) / 2}
        y={y + 32 * scale + 4}
        textAnchor="middle"
        fontSize={Math.max(13, 15 * scale)}
        className="fill-chalk-muted"
        aria-hidden="true"
      >
        {closed ? 'closed' : 'open'}
      </text>
      <rect
        className="focus-frame stroke-chalk"
        x={start - pad}
        y={y - 62 * scale}
        width={end - start + pad * 2}
        height={106 * scale}
        rx={8}
        fill="none"
        strokeWidth={3}
      />
    </g>
  )
}
