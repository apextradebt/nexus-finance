import { formatEuros, formatPercent } from './format'
import type {
  CalculationType,
  ExecutableFiscalRule,
  RuleBracket,
} from './types'
import { evaluatePublicodesRule } from './publicodesAdapter'

export interface FormulaEvalInput {
  base: number
  holdingPercent: number
  holdingYears: number
  taxOption: 'PFU' | 'BAREME'
}

export interface FormulaEvalOutput {
  taxAmount: number
  trace: string[]
  calculationType: CalculationType
}

/**
 * Évaluateur arithmétique récursif sécurisé (aucun eval / Function).
 * Supporte : +, -, *, /, parenthèses, min(a, b), max(a, b), nombres décimaux et variables nommées.
 */
export function evaluateSafeArithmetic(
  expression: string,
  variables: Record<string, number>,
): number {
  const tokens = tokenize(expression)
  let pos = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseExpression(): number {
    let left = parseTerm()
    while (peek() === '+' || peek() === '-') {
      const op = consume()
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseTerm(): number {
    let left = parseFactor()
    while (peek() === '*' || peek() === '/') {
      const op = consume()
      const right = parseFactor()
      left = op === '*' ? left * right : right === 0 ? 0 : left / right
    }
    return left
  }

  function parseFactor(): number {
    const token = peek()
    if (!token) return 0

    if (token === '+') {
      consume()
      return parseFactor()
    }
    if (token === '-') {
      consume()
      return -parseFactor()
    }
    if (token === '(') {
      consume()
      const val = parseExpression()
      if (peek() === ')') consume()
      return val
    }
    if (token === 'min' || token === 'max') {
      const fn = consume()
      if (peek() === '(') consume()
      const args: number[] = []
      if (peek() !== ')') {
        args.push(parseExpression())
        while (peek() === ',') {
          consume()
          args.push(parseExpression())
        }
      }
      if (peek() === ')') consume()
      if (args.length === 0) return 0
      return fn === 'min' ? Math.min(...args) : Math.max(...args)
    }

    consume()
    const num = Number(token)
    if (!Number.isNaN(num)) return num
    return variables[token] ?? 0
  }

  const result = parseExpression()
  return Number.isFinite(result) ? result : 0
}

function tokenize(expr: string): string[] {
  const result: string[] = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if ('+-*/(),'.includes(ch)) {
      result.push(ch)
      i++
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let num = ''
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        num += expr[i++]
      }
      result.push(num)
      continue
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = ''
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        ident += expr[i++]
      }
      result.push(ident)
      continue
    }
    i++
  }
  return result
}

export function evaluateProgressiveBrackets(
  base: number,
  brackets: RuleBracket[],
): { total: number; lines: string[] } {
  if (base <= 0 || brackets.length === 0) {
    return { total: 0, lines: [] }
  }

  const sorted = [...brackets].sort((a, b) => {
    if (a.upTo === null) return 1
    if (b.upTo === null) return -1
    return a.upTo - b.upTo
  })

  let prevCap = 0
  let total = 0
  const lines: string[] = []

  for (const bracket of sorted) {
    if (base <= prevCap) break
    const upper = bracket.upTo === null ? base : Math.min(base, bracket.upTo)
    const slice = Math.max(0, upper - prevCap)
    if (slice > 0) {
      const tax = slice * bracket.rate
      total += tax
      const capLabel =
        bracket.upTo === null
          ? `au-delà de ${formatEuros(prevCap)}`
          : `de ${formatEuros(prevCap)} à ${formatEuros(bracket.upTo)}`
      lines.push(
        `Tranche ${capLabel} : ${formatEuros(slice)} × ${formatPercent(bracket.rate)} = ${formatEuros(tax)}`,
      )
    }
    if (bracket.upTo !== null) {
      prevCap = bracket.upTo
    }
  }

  return { total, lines }
}

export function evaluateRuleFormula(
  rule: ExecutableFiscalRule,
  input: FormulaEvalInput,
): FormulaEvalOutput {
  const base = Math.max(0, input.base)
  const params = rule.parameters ?? {}
  const calcType: CalculationType = rule.calculationType ?? 'FIXED_RATE'

  if (base <= 0) {
    return { taxAmount: 0, trace: ['Base imposable nulle (0 €).'], calculationType: calcType }
  }

  switch (calcType) {
    case 'FIXED_RATE': {
      const abatement = params.abatementRate ?? 0
      const taxableBase = base * (1 - abatement)
      const rate = params.rate ?? 0
      const taxAmount = Math.max(0, taxableBase * rate)
      const trace: string[] = []
      if (abatement > 0) {
        trace.push(
          `Abattement ${formatPercent(abatement)} : ${formatEuros(base)} → assiette ${formatEuros(taxableBase)}`,
        )
      }
      trace.push(
        `${rule.title} : ${formatEuros(taxableBase)} × ${formatPercent(rate)} = ${formatEuros(taxAmount)}`,
      )
      return { taxAmount, trace, calculationType: calcType }
    }

    case 'PROGRESSIVE_BRACKETS': {
      const abatement = params.abatementRate ?? 0
      const socialLeviesRate = params.socialLeviesRate ?? 0
      const deductibleCsgRate = params.deductibleCsgRate ?? 0

      const socialLevies = base * socialLeviesRate
      const deductibleCsg = base * deductibleCsgRate
      const taxableBase = Math.max(0, base * (1 - abatement) - deductibleCsg)

      const { total: irTotal, lines } = evaluateProgressiveBrackets(
        taxableBase,
        params.brackets ?? [],
      )
      const total = socialLevies + irTotal
      const trace: string[] = []
      if (socialLeviesRate > 0) {
        trace.push(
          `Prélèvements sociaux (${formatPercent(socialLeviesRate)}) sur ${formatEuros(base)} = ${formatEuros(socialLevies)}`,
        )
      }
      if (abatement > 0 || deductibleCsgRate > 0) {
        const csgNote =
          deductibleCsgRate > 0
            ? ` et CSG déductible (${formatPercent(deductibleCsgRate)} = -${formatEuros(deductibleCsg)})`
            : ''
        trace.push(
          `Assiette IR après abattement ${formatPercent(abatement)}${csgNote} : ${formatEuros(taxableBase)}`,
        )
      }
      trace.push(...lines)
      trace.push(`Total ${rule.title} = ${formatEuros(total)}`)
      return { taxAmount: Math.max(0, total), trace, calculationType: calcType }
    }

    case 'MERE_FILLE_QPFC': {
      const qpfRate = params.qpfRate ?? 0.05
      const isRate = params.isRate ?? 0.25
      const qpfBase = base * qpfRate
      const taxAmount = Math.max(0, qpfBase * isRate)
      const effectiveRate = qpfRate * isRate
      return {
        taxAmount,
        trace: [
          `Régime mère-fille (détention ${input.holdingPercent} %, ${input.holdingYears} an(s)) : 95 % exonéré`,
          `Quote-part frais et charges (${formatPercent(qpfRate)}) : ${formatEuros(base)} × ${formatPercent(qpfRate)} = ${formatEuros(qpfBase)}`,
          `IS sur QPFC (${formatPercent(isRate)}) : ${formatEuros(qpfBase)} × ${formatPercent(isRate)} = ${formatEuros(taxAmount)} (taux effectif ${formatPercent(effectiveRate, 2)})`,
        ],
        calculationType: calcType,
      }
    }

    case 'PUBLICODES': {
      const pubRes = evaluatePublicodesRule(params.publicodesRule ?? 'sas_president_salary', base, params.rate)
      return {
        taxAmount: Math.max(0, pubRes.taxAmount),
        trace: pubRes.trace,
        calculationType: calcType,
      }
    }

    case 'CUSTOM_FORMULA': {
      const expr = params.formula?.trim() || 'base * taux'
      const raw = evaluateSafeArithmetic(expr, {
        base,
        montant: base,
        taux: params.rate ?? 0,
        pass: params.passCeiling ?? 47100,
        smic: params.smicAnnual ?? 21622,
        detention: input.holdingPercent,
      })
      const taxAmount = Math.max(0, Math.min(base, raw))
      return {
        taxAmount,
        trace: [`Formule « ${expr} » sur ${formatEuros(base)} = ${formatEuros(taxAmount)}`],
        calculationType: calcType,
      }
    }
  }
}
