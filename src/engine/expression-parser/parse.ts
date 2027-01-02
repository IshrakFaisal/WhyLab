import type { FormulaNode, Operator } from './ast'

/** Also limits nesting depth, because every bracket takes up characters. */
export const MAX_FORMULA_LENGTH = 200

export type ParseResult = { ok: true; node: FormulaNode } | { ok: false; error: string }

/** What the formula predicts, so error messages can name it. */
export interface Claim {
  target: string
  example: string
}
const VOLTAGE: Claim = { target: 'V', example: '10*I' }

type Token =
  | { type: 'number'; text: string; value: number }
  | { type: 'name'; text: string }
  | { type: 'operator'; text: Operator }
  | { type: 'open'; text: '(' }
  | { type: 'close'; text: ')' }

class FormulaError extends Error {}

const SPACE = /\s/
const NUMBER_CHARACTER = /[0-9.]/
const VALID_NUMBER = /^(\d+\.?\d*|\.\d+)$/
const NAME = /^[A-Za-z_][A-Za-z0-9_]*/

/**
 * Turns a formula into a syntax tree. Only numbers, the given variables,
 * + - * / ^ and round brackets are accepted. Nothing is ever executed as code.
 *
 *   sum     = product (("+" | "-") product)*
 *   product = signed (("*" | "/") signed)*
 *   signed  = ("+" | "-") signed | power
 *   power   = value ("^" signed)?          so -I^2 is -(I^2) and 2^3^2 is 2^(3^2)
 *   value   = number | variable | "(" sum ")"
 */
export function parseFormula(source: string, variables: readonly string[], about: Claim = VOLTAGE): ParseResult {
  try {
    return { ok: true, node: new Parser(tokenize(source, variables, about)).parse() }
  } catch (error) {
    if (error instanceof FormulaError) return { ok: false, error: error.message }
    throw error
  }
}

function tokenize(source: string, variables: readonly string[], { target, example }: Claim): Token[] {
  if (source.trim() === '') throw new FormulaError(`Type a formula for ${target}, for example ${example}.`)
  if (source.length > MAX_FORMULA_LENGTH) {
    throw new FormulaError(`This formula is too long. Use at most ${MAX_FORMULA_LENGTH} characters.`)
  }
  // Checked first, so "V = I*R" gets this message and not one about V.
  if (source.includes('=')) throw new FormulaError(`Type only the right-hand side. "${target} =" is already there.`)

  const tokens: Token[] = []
  let position = 0
  while (position < source.length) {
    const character = source.charAt(position)

    if (SPACE.test(character)) {
      position += 1
    } else if (NUMBER_CHARACTER.test(character)) {
      let end = position
      while (end < source.length && NUMBER_CHARACTER.test(source.charAt(end))) end += 1
      const text = source.slice(position, end)
      if (!VALID_NUMBER.test(text)) throw new FormulaError(`"${text}" is not a valid number.`)
      tokens.push({ type: 'number', text, value: Number(text) })
      position = end
    } else if (NAME.test(character)) {
      const text = NAME.exec(source.slice(position))?.[0] ?? character
      position += text.length
      const isCall = source.slice(position).trimStart().startsWith('(')
      if (!variables.includes(text)) throw new FormulaError(describeUnknownName(text, isCall, variables, target))
      tokens.push({ type: 'name', text })
    } else {
      // A code point, so an emoji is reported whole and not as half a surrogate pair.
      tokens.push(symbolToken(String.fromCodePoint(source.codePointAt(position) ?? 0)))
      position += 1
    }
  }
  return tokens
}

function symbolToken(character: string): Token {
  switch (character) {
    case '+':
    case '-':
    case '*':
    case '/':
    case '^':
      return { type: 'operator', text: character }
    case '(':
      return { type: 'open', text: character }
    case ')':
      return { type: 'close', text: character }
    case '×':
    case '·':
      throw new FormulaError('Use * to multiply.')
    case '÷':
      throw new FormulaError('Use / to divide.')
    case '−':
    case '–':
      throw new FormulaError('Use the - key for minus.')
    case ',':
      throw new FormulaError('Use a point for decimals, for example 1.5.')
    default:
      throw new FormulaError(`"${character}" can't be used here. Use numbers, + - * / ^ and ( ).`)
  }
}

function describeUnknownName(name: string, isCall: boolean, variables: readonly string[], target: string): string {
  const list = [variables.slice(0, -1).join(', '), variables.at(-1)].filter(Boolean).join(' and ')
  if (isCall) return `Functions such as ${name}() are not supported. Use ${list} with + - * / ^ and ( ).`
  if (variables.includes(name.toUpperCase())) return `Use a capital ${name.toUpperCase()} instead of ${name}.`
  if (variables.includes(name.toLowerCase())) return `Use a small letter: ${name.toLowerCase()}.`
  if (name.toUpperCase() === target) return `${target} is what your formula predicts. Build it from ${list}.`
  const parts = splitNames(name, variables)
  if (parts) return `Put a * between variables: ${parts.join('*')}.`
  return `"${name}" is not a variable here. Use ${list}.`
}

/** Splits names run together, such as m1v1 into m1 and v1. Null if any part is unknown. */
function splitNames(name: string, variables: readonly string[]): string[] | null {
  if (name === '') return []
  for (const variable of variables) {
    const rest = name.startsWith(variable) ? splitNames(name.slice(variable.length), variables) : null
    if (rest) return [variable, ...rest]
  }
  return null
}

class Parser {
  private position = 0

  constructor(private readonly tokens: Token[]) {}

  parse(): FormulaNode {
    const node = this.sum()
    const extra = this.peek()
    if (extra?.type === 'close') throw new FormulaError('There is a ) without a matching opening bracket.')
    if (extra) {
      throw new FormulaError(`Add an operator such as * between "${this.previousText()}" and "${extra.text}".`)
    }
    return node
  }

  private sum(): FormulaNode {
    let left = this.product()
    for (let operator = this.take('+', '-'); operator; operator = this.take('+', '-')) {
      left = { kind: 'binary', operator, left, right: this.product() }
    }
    return left
  }

  private product(): FormulaNode {
    let left = this.signed()
    for (let operator = this.take('*', '/'); operator; operator = this.take('*', '/')) {
      left = { kind: 'binary', operator, left, right: this.signed() }
    }
    return left
  }

  private signed(): FormulaNode {
    const sign = this.take('+', '-')
    if (!sign) return this.power()
    const operand = this.signed()
    return sign === '-' ? { kind: 'negate', operand } : operand
  }

  private power(): FormulaNode {
    const left = this.value()
    const operator = this.take('^')
    return operator ? { kind: 'binary', operator, left, right: this.signed() } : left
  }

  private value(): FormulaNode {
    const token = this.peek()
    if (!token) throw new FormulaError(`Something is missing after "${this.previousText()}".`)
    this.position += 1

    if (token.type === 'number') return { kind: 'number', value: token.value }
    if (token.type === 'name') return { kind: 'variable', name: token.text }
    if (token.type !== 'open') throw new FormulaError(`Something is missing before "${token.text}".`)

    const inside = this.sum()
    const next = this.peek()
    if (!next) throw new FormulaError('A bracket is not closed. Add a ).')
    if (next.type !== 'close') {
      throw new FormulaError(`Add an operator such as * between "${this.previousText()}" and "${next.text}".`)
    }
    this.position += 1
    return inside
  }

  private peek(): Token | undefined {
    return this.tokens[this.position]
  }

  private previousText(): string {
    return this.tokens[this.position - 1]?.text ?? ''
  }

  private take(...operators: Operator[]): Operator | null {
    const token = this.peek()
    if (token?.type !== 'operator' || !operators.includes(token.text)) return null
    this.position += 1
    return token.text
  }
}
