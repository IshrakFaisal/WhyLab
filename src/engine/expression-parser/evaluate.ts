import type { FormulaNode, Operator } from './ast'

export type EvaluationProblem = 'division-by-zero' | 'not-real' | 'too-large' | 'unknown-variable'

export type EvaluationResult = { ok: true; value: number } | { ok: false; problem: EvaluationProblem }

/** Calculates a syntax tree. A successful result is always a finite number. */
export function evaluate(node: FormulaNode, variables: Readonly<Record<string, number>>): EvaluationResult {
  switch (node.kind) {
    case 'number':
      return finite(node.value)
    case 'variable': {
      const value = variables[node.name]
      return value === undefined ? { ok: false, problem: 'unknown-variable' } : finite(value)
    }
    case 'negate': {
      const operand = evaluate(node.operand, variables)
      return operand.ok ? { ok: true, value: -operand.value } : operand
    }
    case 'binary': {
      const left = evaluate(node.left, variables)
      if (!left.ok) return left
      const right = evaluate(node.right, variables)
      if (!right.ok) return right
      return apply(node.operator, left.value, right.value)
    }
  }
}

function apply(operator: Operator, left: number, right: number): EvaluationResult {
  switch (operator) {
    case '+':
      return finite(left + right)
    case '-':
      return finite(left - right)
    case '*':
      return finite(left * right)
    case '/':
      return right === 0 ? { ok: false, problem: 'division-by-zero' } : finite(left / right)
    case '^':
      return left === 0 && right < 0 ? { ok: false, problem: 'division-by-zero' } : finite(left ** right)
  }
}

function finite(value: number): EvaluationResult {
  if (Number.isNaN(value)) return { ok: false, problem: 'not-real' }
  if (!Number.isFinite(value)) return { ok: false, problem: 'too-large' }
  return { ok: true, value }
}
