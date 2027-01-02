interface Base {
  id: string
  from: string
  to: string
}
/** Parts of a linear DC circuit. Anything that bends or changes with time needs its own model. */
export type Part =
  | (Base & { kind: 'resistor'; ohms: number })
  /** Holds `from` above `to` by `volts`. */
  | (Base & { kind: 'voltage'; volts: number })
  /** Drives `amps` through itself from `from` to `to`. */
  | (Base & { kind: 'current'; amps: number })

export interface Solution {
  ok: true
  /** Voltage of each node above ground. */
  voltages: Record<string, number>
  /** Current through each part, from `from` to `to`. */
  currents: Record<string, number>
  /** Power each part takes in. Negative for a part that supplies energy. */
  powers: Record<string, number>
  /** Largest error left in Kirchhoff's two laws, as a check on the arithmetic. */
  residual: { current: number; voltage: number }
}
export type SolveResult = Solution | { ok: false; error: string }

export const GROUND = '0'

/**
 * Modified nodal analysis. The unknowns are every node's voltage and every voltage source's current.
 * Each node gives one equation (currents leaving it add up to zero), and each voltage source gives one
 * (the voltage it holds).
 */
export function solveCircuit(parts: readonly Part[]): SolveResult {
  const error = findProblem(parts)
  if (error) return { ok: false, error }

  const nodes = [...new Set(parts.flatMap(({ from, to }) => [from, to]))].filter((node) => node !== GROUND)
  const sources = parts.filter((part) => part.kind === 'voltage')
  const size = nodes.length + sources.length
  const matrix = Array.from({ length: size }, () => new Array<number>(size + 1).fill(0))
  const row = new Map(nodes.map((node, i) => [node, i]))
  const add = (r: number | undefined, c: number | undefined, value: number) => {
    if (r !== undefined && c !== undefined) matrix[r]![c]! += value // ground has no row
  }

  for (const part of parts) {
    const [from, to] = [row.get(part.from), row.get(part.to)]
    if (part.kind === 'resistor') {
      add(from, from, 1 / part.ohms)
      add(to, to, 1 / part.ohms)
      add(from, to, -1 / part.ohms)
      add(to, from, -1 / part.ohms)
    } else if (part.kind === 'current') {
      add(from, size, -part.amps)
      add(to, size, part.amps)
    } else {
      const own = nodes.length + sources.indexOf(part)
      add(from, own, 1)
      add(to, own, -1)
      add(own, from, 1)
      add(own, to, -1)
      add(own, size, part.volts)
    }
  }

  const answer = eliminate(matrix)
  if (!answer) return { ok: false, error: 'This circuit has no single answer. Look for sources that contradict each other, or a current source with no path.' }

  const voltages: Record<string, number> = { [GROUND]: 0 }
  nodes.forEach((node, i) => (voltages[node] = answer[i]!))
  const currents: Record<string, number> = {}
  const powers: Record<string, number> = {}
  const leaving: Record<string, number> = {}
  let voltageError = 0
  for (const part of parts) {
    const across = voltages[part.from]! - voltages[part.to]!
    const current = part.kind === 'resistor' ? across / part.ohms : part.kind === 'current' ? part.amps : answer[nodes.length + sources.indexOf(part)]!
    if (part.kind === 'voltage') voltageError = Math.max(voltageError, Math.abs(across - part.volts))
    currents[part.id] = current
    powers[part.id] = across * current
    leaving[part.from] = (leaving[part.from] ?? 0) + current
    leaving[part.to] = (leaving[part.to] ?? 0) - current
  }
  const residual = { current: Math.max(...Object.values(leaving).map(Math.abs)), voltage: voltageError }
  return { ok: true, voltages, currents, powers, residual }
}

function findProblem(parts: readonly Part[]): string | null {
  if (parts.length === 0) return 'This circuit has no parts.'
  const ids = new Set<string>()
  for (const part of parts) {
    if (ids.has(part.id)) return `Two parts are called ${part.id}.`
    ids.add(part.id)
    if (part.kind === 'resistor') {
      if (!(part.ohms > 0) || !Number.isFinite(part.ohms)) return `${part.id} needs a resistance above zero.`
    } else if (!Number.isFinite(part.kind === 'voltage' ? part.volts : part.amps)) return `${part.id} needs a finite value.`
  }
  if (!parts.some(({ from, to }) => from === GROUND || to === GROUND)) return `No part is connected to ground (node ${GROUND}).`

  const reached = new Set([GROUND])
  for (let grew = true; grew; ) {
    grew = false
    for (const { from, to } of parts) {
      if (reached.has(from) === reached.has(to)) continue
      reached.add(from).add(to)
      grew = true
    }
  }
  const island = parts.find(({ from }) => !reached.has(from))
  return island ? `${island.id} is not connected to the rest of the circuit.` : null
}

/** Gaussian elimination, swapping in the largest pivot each time. Null if the equations have no single answer. */
function eliminate(matrix: number[][]): number[] | null {
  const size = matrix.length
  for (let column = 0; column < size; column += 1) {
    let best = column
    for (let r = column + 1; r < size; r += 1) if (Math.abs(matrix[r]![column]!) > Math.abs(matrix[best]![column]!)) best = r
    if (Math.abs(matrix[best]![column]!) < 1e-12) return null
    ;[matrix[column], matrix[best]] = [matrix[best]!, matrix[column]!]
    const pivot = matrix[column]!
    for (let r = 0; r < size; r += 1) {
      if (r === column) continue
      const factor = matrix[r]![column]! / pivot[column]!
      if (factor !== 0) for (let c = column; c <= size; c += 1) matrix[r]![c]! -= factor * pivot[c]!
    }
  }
  return matrix.map((r, i) => r[size]! / r[i]!)
}
