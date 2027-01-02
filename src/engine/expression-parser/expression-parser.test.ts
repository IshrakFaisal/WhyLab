import { describe, expect, it } from 'vitest'
import { evaluate } from './evaluate'
import { MAX_FORMULA_LENGTH, parseFormula } from './parse'

const ALLOWED = ['I', 'R']

function valueOf(source: string, variables = { I: 2, R: 5 }): number {
  const parsed = parseFormula(source, ALLOWED)
  if (!parsed.ok) throw new Error(`Did not parse: ${parsed.error}`)
  const result = evaluate(parsed.node, variables)
  if (!result.ok) throw new Error(`Did not evaluate: ${result.problem}`)
  return result.value
}

function errorOf(source: string): string {
  const parsed = parseFormula(source, ALLOWED)
  if (parsed.ok) throw new Error(`Expected "${source}" to be rejected`)
  return parsed.error
}

function problemOf(source: string, variables = { I: 2, R: 5 }): string {
  const parsed = parseFormula(source, ALLOWED)
  if (!parsed.ok) throw new Error(`Did not parse: ${parsed.error}`)
  const result = evaluate(parsed.node, variables)
  if (result.ok) throw new Error(`Expected a problem, got ${result.value}`)
  return result.problem
}

describe('supported arithmetic', () => {
  it.each([
    ['I*R', 10],
    ['10*I', 20],
    ['I+R', 7],
    ['R-I-1', 2],
    ['R/I/5', 0.5],
    ['1+2*3', 7],
    ['(1+2)*3', 9],
    ['2^3^2', 512],
    ['-I^2', -4],
    ['(-I)^2', 4],
    ['2^-1', 0.5],
    ['2*-3', -6],
    ['+I', 2],
    ['.5*I', 1],
    ['1.25*I', 2.5],
    ['  I  *\tR ', 10],
  ])('%s = %d', (source, expected) => {
    expect(valueOf(source)).toBeCloseTo(expected, 12)
  })
})

describe('rejected input has a clear message', () => {
  it.each(['', '   '])('empty input %j', (source) => {
    expect(errorOf(source)).toMatch(/type a formula/i)
  })

  it('unknown variables', () => {
    expect(errorOf('10*X')).toMatch(/"X" is not a variable here/)
  })

  it('names with numbers in them, run together or in capitals', () => {
    const errorFor = (source: string) => {
      const parsed = parseFormula(source, ['m1', 'v1', 'm2', 'v2'])
      return parsed.ok ? null : parsed.error
    }
    expect(errorFor('m1v1 + m2v2')).toBe('Put a * between variables: m1*v1.')
    expect(errorFor('M1*v1')).toBe('Use a small letter: m1.')
    expect(errorFor('m1v3')).toMatch(/"m1v3" is not a variable here/)
    expect(errorFor('m1*v1 + m2*v2')).toBeNull()
  })

  it('a lower-case variable', () => {
    expect(errorOf('10*i')).toMatch(/capital I/)
  })

  it('the quantity being predicted', () => {
    expect(errorOf('V/2')).toMatch(/V is what your formula predicts/)
  })

  it.each(['sin(I)', 'alert(1)', 'constructor(I)', 'sqrt (R)'])('function call %s', (source) => {
    expect(errorOf(source)).toMatch(/functions .* are not supported/i)
  })

  it.each(['__proto__', 'constructor', 'toString', 'I.constructor', 'I["x"]', '`1`', 'I;R', 'I=>R'])(
    'JavaScript syntax %s',
    (source) => {
      expect(errorOf(source).length).toBeGreaterThan(0)
    },
  )

  it.each(['10I', 'I R', 'I(R)', '(I)(R)', '2(I)', 'IR'])('missing multiplication sign in %s', (source) => {
    expect(errorOf(source)).toMatch(/\*/)
  })

  it('an equals sign', () => {
    expect(errorOf('V = I*R')).toMatch(/right-hand side/)
  })

  it.each(['I ×R', 'I·R'])('typographic multiplication in %s', (source) => {
    expect(errorOf(source)).toMatch(/use \* to multiply/i)
  })

  it('an emoji, shown whole', () => {
    expect(errorOf('I*🔥')).toContain('"🔥"')
  })

  it('a decimal comma', () => {
    expect(errorOf('1,5*I')).toMatch(/point for decimals/)
  })

  it.each(['1.2.3', '.', '1..2'])('malformed number %s', (source) => {
    expect(errorOf(source)).toMatch(/not a valid number/)
  })

  it.each(['I*', '*I', 'I+*R', '(', '()'])('missing value in %s', (source) => {
    expect(errorOf(source)).toMatch(/missing/i)
  })

  it.each(['(I*R', 'I*R)'])('unbalanced brackets in %s', (source) => {
    expect(errorOf(source)).toMatch(/bracket/)
  })

  it('formulas that are too long', () => {
    expect(errorOf('1+'.repeat(MAX_FORMULA_LENGTH))).toMatch(/too long/)
  })

  it('accepts the deepest nesting the length limit allows', () => {
    const depth = Math.floor((MAX_FORMULA_LENGTH - 1) / 2)
    expect(valueOf('('.repeat(depth) + 'I' + ')'.repeat(depth))).toBe(2)
  })
})

describe('values that cannot be calculated', () => {
  it.each(['1/0', 'I/(R-R)', '(R-R)^-1', '0/0'])('division by zero in %s', (source) => {
    expect(problemOf(source)).toBe('division-by-zero')
  })

  it('a fractional power of a negative number', () => {
    expect(problemOf('(0-I)^0.5')).toBe('not-real')
  })

  it.each(['10^999', '-10^999', '10^200*10^200'])('overflow in %s', (source) => {
    expect(problemOf(source)).toBe('too-large')
  })
})
