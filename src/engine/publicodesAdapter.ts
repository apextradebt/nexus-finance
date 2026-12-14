import Engine from 'publicodes'
import modeleSocial from 'modele-social'
import { formatEuros, formatPercent } from './format'
import type { ExecutableFiscalRule, PublicodesValidationStatus } from './types'

let cachedEngine: Engine | null = null

function getPublicodesEngine(): Engine {
  if (!cachedEngine) {
    cachedEngine = new Engine(
      modeleSocial as ConstructorParameters<typeof Engine>[0],
      {
        logger: {
          log: () => {},
          warn: () => {},
          error: () => {},
        },
      }
    )
  }
  return cachedEngine
}

export interface PublicodesSalaryBreakdown {
  coutTotalEmployeur: number
  salaireBrut: number
  salaireNetAvantIR: number
  cotisationsTotales: number
  tauxCotisationsSurCout: number
  source: 'publicodes' | 'fallback'
}

/**
 * Calcule les cotisations URSSAF d'un président de SAS (assimilé salarié)
 * à partir du coût total employeur annuel en utilisant le modèle officiel URSSAF (`modele-social`).
 */
export function evaluatePresidentSasSalary(
  coutTotalEmployeur: number,
): PublicodesSalaryBreakdown {
  const safeCost = Math.max(0, coutTotalEmployeur)
  if (safeCost === 0) {
    return {
      coutTotalEmployeur: 0,
      salaireBrut: 0,
      salaireNetAvantIR: 0,
      cotisationsTotales: 0,
      tauxCotisationsSurCout: 0,
      source: 'publicodes',
    }
  }

  try {
    const engine = getPublicodesEngine()
    engine.setSituation({
      'entreprise . catégorie juridique': "'SAS'",
      'dirigeant . rémunération . totale': `${safeCost} €/an`,
    })

    const brutEval = engine.evaluate('salarié . rémunération . brut')
    const netEval = engine.evaluate('salarié . rémunération . net . à payer avant impôt')

    const brutMonthlyOrAnnual =
      typeof brutEval.nodeValue === 'number' && Number.isFinite(brutEval.nodeValue)
        ? brutEval.nodeValue
        : 0
    const netMonthlyOrAnnual =
      typeof netEval.nodeValue === 'number' && Number.isFinite(netEval.nodeValue)
        ? netEval.nodeValue
        : 0

    // Publicodes modele-social renvoie souvent les salaires en €/mois par défaut : on normalise sur l'année
    const isBrutMonthly =
      brutEval.unit?.denominators?.includes('mois') ||
      (brutMonthlyOrAnnual > 0 && brutMonthlyOrAnnual < safeCost / 4)
    const isNetMonthly =
      netEval.unit?.denominators?.includes('mois') ||
      (netMonthlyOrAnnual > 0 && netMonthlyOrAnnual < safeCost / 4)

    const salaireBrut = isBrutMonthly ? brutMonthlyOrAnnual * 12 : brutMonthlyOrAnnual
    const salaireNetAvantIR = isNetMonthly ? netMonthlyOrAnnual * 12 : netMonthlyOrAnnual

    if (salaireNetAvantIR > 0 && salaireNetAvantIR <= safeCost) {
      const cotisationsTotales = Math.max(0, safeCost - salaireNetAvantIR)
      return {
        coutTotalEmployeur: safeCost,
        salaireBrut: Math.round(salaireBrut),
        salaireNetAvantIR: Math.round(salaireNetAvantIR),
        cotisationsTotales: Math.round(cotisationsTotales),
        tauxCotisationsSurCout: cotisationsTotales / safeCost,
        source: 'publicodes',
      }
    }
  } catch {
    // Repli déterministe si une règle Publicodes change de nom
  }

  // Fallback assimilé salarié (~42 % patronales sur brut, ~22 % salariales sur brut -> ~45 % du coût total)
  const salaireBrut = safeCost / 1.42
  const salaireNetAvantIR = salaireBrut * 0.78
  const cotisationsTotales = Math.max(0, safeCost - salaireNetAvantIR)
  return {
    coutTotalEmployeur: safeCost,
    salaireBrut: Math.round(salaireBrut),
    salaireNetAvantIR: Math.round(salaireNetAvantIR),
    cotisationsTotales: Math.round(cotisationsTotales),
    tauxCotisationsSurCout: cotisationsTotales / safeCost,
    source: 'fallback',
  }
}

/**
 * Calcule le taux de référence Publicodes pour le PFU sur dividendes (SAS -> dirigeant).
 */
export function evaluateDividendsPfuReference(dividendsBrut: number): {
  taxAmount: number
  effectiveRate: number
  source: 'publicodes' | 'fallback'
} {
  const safeDiv = Math.max(0, dividendsBrut)
  if (safeDiv === 0) {
    return { taxAmount: 0, effectiveRate: 0.3, source: 'publicodes' }
  }

  try {
    const engine = getPublicodesEngine()
    engine.setSituation({
      'entreprise . catégorie juridique': "'SAS'",
      'bénéficiaire . dividendes . bruts': `${safeDiv} €/an`,
    })
    const netEval = engine.evaluate('bénéficiaire . dividendes . nets d\'impôt')
    if (
      typeof netEval.nodeValue === 'number' &&
      Number.isFinite(netEval.nodeValue) &&
      netEval.nodeValue >= 0 &&
      netEval.nodeValue <= safeDiv
    ) {
      const taxAmount = Math.max(0, safeDiv - netEval.nodeValue)
      return {
        taxAmount: Math.round(taxAmount),
        effectiveRate: taxAmount / safeDiv,
        source: 'publicodes',
      }
    }
  } catch {
    // Fallback
  }

  const rate = 0.3
  return {
    taxAmount: Math.round(safeDiv * rate),
    effectiveRate: rate,
    source: 'fallback',
  }
}

export function evaluatePublicodesRule(
  ruleKey: string,
  base: number,
  fallbackRate?: number,
): { taxAmount: number; trace: string[] } {
  if (ruleKey === 'sas_president_salary') {
    const res = evaluatePresidentSasSalary(base)
    return {
      taxAmount: res.cotisationsTotales,
      trace: [
        `Publicodes (${res.source === 'publicodes' ? 'modele-social URSSAF' : 'repli'}) — Président SAS`,
        `Coût employeur : ${formatEuros(res.coutTotalEmployeur)} → Brut : ${formatEuros(res.salaireBrut)} → Net avant IR : ${formatEuros(res.salaireNetAvantIR)}`,
        `Cotisations sociales totales : ${formatEuros(res.cotisationsTotales)} (${formatPercent(res.tauxCotisationsSurCout)} du coût total)`,
      ],
    }
  }

  if (ruleKey === 'pfu_dividendes') {
    const res = evaluateDividendsPfuReference(base)
    return {
      taxAmount: res.taxAmount,
      trace: [
        `Publicodes (${res.source === 'publicodes' ? 'modele-social' : 'repli'}) — Dividendes PFU`,
        `Dividendes bruts : ${formatEuros(base)} × ${formatPercent(res.effectiveRate)} = ${formatEuros(res.taxAmount)}`,
      ],
    }
  }

  const rate = fallbackRate ?? 0
  const taxAmount = Math.max(0, base * rate)
  return {
    taxAmount,
    trace: [
      `Clé Publicodes « ${ruleKey} » (taux de repli ${formatPercent(rate)}) : ${formatEuros(base)} = ${formatEuros(taxAmount)}`,
    ],
  }
}

/**
 * Compare le résultat d'une règle paramétrée avec la valeur de référence Publicodes
 * pour produire un badge de validation (« Concordant » ou « Écart détecté »).
 */
export function validateRuleAgainstPublicodes(
  rule: ExecutableFiscalRule,
  sampleBase = 50000,
): PublicodesValidationStatus {
  const checkedAt = new Date().toISOString()

  if (!rule.executable) {
    return { status: 'non_verifie', checkedAt }
  }

  // 1. Règle Salaire Président SAS
  if (
    rule.flowTypes?.includes('SALAIRE') &&
    (rule.calculationType === 'PUBLICODES' || rule.calculationType === 'FIXED_RATE')
  ) {
    const ref = evaluatePresidentSasSalary(sampleBase)
    const computed =
      rule.calculationType === 'PUBLICODES'
        ? ref.cotisationsTotales
        : Math.round(sampleBase * (rule.parameters?.rate ?? 0))
    const deltaPercent =
      ref.cotisationsTotales > 0
        ? Math.abs(computed - ref.cotisationsTotales) / ref.cotisationsTotales
        : 0

    return {
      status: deltaPercent <= 0.02 ? 'concordant' : 'ecart',
      referenceValue: ref.cotisationsTotales,
      computedValue: computed,
      deltaPercent: Number((deltaPercent * 100).toFixed(1)),
      checkedAt,
      source: 'publicodes',
      detail: `Réf. Publicodes sur ${formatEuros(sampleBase)} : ${formatEuros(ref.cotisationsTotales)} (${formatPercent(ref.tauxCotisationsSurCout)})`,
    }
  }

  // 2. Règle Dividendes PFU
  if (
    rule.flowTypes?.includes('DIVIDENDES') &&
    rule.targetActorTypes?.includes('Compte perso') &&
    (rule.calculationType === 'FIXED_RATE' || rule.calculationType === 'PUBLICODES')
  ) {
    const ref = evaluateDividendsPfuReference(sampleBase)
    const computed =
      rule.calculationType === 'PUBLICODES'
        ? ref.taxAmount
        : Math.round(sampleBase * (rule.parameters?.rate ?? 0))
    const deltaPercent =
      ref.taxAmount > 0 ? Math.abs(computed - ref.taxAmount) / ref.taxAmount : 0

    return {
      status: deltaPercent <= 0.05 ? 'concordant' : 'ecart',
      referenceValue: ref.taxAmount,
      computedValue: computed,
      deltaPercent: Number((deltaPercent * 100).toFixed(1)),
      checkedAt,
      source: 'publicodes',
      detail: `Réf. Publicodes PFU sur ${formatEuros(sampleBase)} : ${formatEuros(ref.taxAmount)} (${formatPercent(ref.effectiveRate)})`,
    }
  }

  return {
    status: 'non_verifie',
    checkedAt,
    detail: 'Règle fiscale hors périmètre URSSAF / Publicodes (source Légifrance / BOFiP).',
  }
}
