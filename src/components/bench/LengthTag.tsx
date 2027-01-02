/** A label that follows a sliding contact. */
export function LengthTag({ x, y, size, max, label }: { x: number; y: number; size: number; max: number; label: string }) {
  const width = label.length * size * 0.56 + size
  const centre = Math.min(x, max - width / 2)
  return (
    <g>
      <rect x={centre - width / 2} y={y - size * 0.3} width={width} height={size * 1.5} rx={size * 0.4} className="fill-chalk" />
      <text x={centre} y={y + size * 0.8} textAnchor="middle" fontSize={size * 0.9} className="fill-bench font-mono font-medium">
        {label}
      </text>
    </g>
  )
}
