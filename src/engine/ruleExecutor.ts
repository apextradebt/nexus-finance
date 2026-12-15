import { formatEuros, formatPercent } from './format'
import { evaluateProgressiveBrackets, evaluateRuleFormula } from './formulaEvaluator'
import { matchRulesForFlow } from './ruleMatcher'
import {
  FLOW_TYPE_META,
  type ActorAccount,
  type ActorNode,
  type AppliedRuleTrace,
  type ExecutableFiscalRule,
  type FlowEdge,
  type FluxContext,
  type FluxResult,
  type SelectableFlowType,
  type TaxLevy,
} from './types'

export { evaluateRuleFormula }

export const PRE_TAX_FLOW_TYPES = new Set<SelectableFlowType>([
  'SALAIRE',
  'MANAGEMENT_FEES',
  'LOYER',
])

export const POST_TAX_FLOW_TYPES = new Set<SelectableFlowType>([
  'DIVIDENDES',
  'REINVESTISSEMENT',
  'PRET_INTRAGROUPE',
])

export function isCompanyActor(actor: ActorNode): boolean {
  return (
    actor.actorType === 'SAS' ||
    actor.actorType === 'Holding' ||
    actor.actorType === 'SARL' ||
    actor.actorType === 'EURL' ||
    actor.actorType === 'SCI'
  )
}

export interface SimulationExecutionState {
  actorMap: Map<string, ActorNode>
  accountsByActorId: Record<string, ActorAccount>
  rules: ExecutableFiscalRule[]
  defaultTaxOption: 'PFU' | 'BAREME'
  getOwnership: (targetActorId: string, sourceActorId: string) => {
    holdingPercent: number
    holdingYears: number
  }
  dividendsReceivedGrossByActor: Map<string, number>
  dividendsTaxableByActor: Map<string, number>
  personSalaryNetBeforeIRByActor: Map<string, number>
  personBaremeDividendBaseByActor: Map<string, number>
  personGlobalIRByActor: Map<string, number>
  fluxResults: FluxResult[]
  totals: {
    etatImpots: number
    etatUrssaf: number
    chiffreAffaires: number
  }
}

export function executeSingleFlow(
  state: SimulationExecutionState,
  flow: FlowEdge,
  resolvedGross: number,
): FluxResult | null {
  const sourceActor = state.actorMap.get(flow.sourceId)
  const targetActor = state.actorMap.get(flow.targetId)
  if (!sourceActor || !targetActor) return null

  const montantBrut = Math.max(0, resolvedGross)
  const { holdingPercent, holdingYears } = state.getOwnership(flow.targetId, flow.sourceId)
  const taxOption = flow.taxOption ?? targetActor.taxOption ?? state.defaultTaxOption

  const ctx: FluxContext = {
    flow,
    montantBrut,
    sourceActor,
    targetActor,
    holdingPercent,
    holdingYears,
    taxOption,
  }

  const { activeRules, disabledRuleIds, allMatchedRuleIds } = matchRulesForFlow(ctx, state.rules)

  const prelevements: TaxLevy[] = []
  const appliedRules: AppliedRuleTrace[] = []
  const traceCalcul: string[] = [
    `Flux ${FLOW_TYPE_META[flow.flowType].label} (${sourceActor.name} → ${targetActor.name}) : montant brut ${formatEuros(montantBrut)}`,
  ]

  let totalPrelevements = 0
  let mereFilleStatus: FluxResult['mereFilleStatus']

  const isInterCompanyISDividend =
    flow.flowType === 'DIVIDENDES' &&
    isCompanyActor(sourceActor) &&
    isCompanyActor(targetActor) &&
    targetActor.taxRegime === 'IS'

  if (isInterCompanyISDividend) {
    // Un dividende reçu par une société à l'IS ne subit pas d'impôt forfaitaire isolé sur la flèche :
    // le brut entre en trésorerie et seule sa part imposable (lue depuis la règle mère-fille active, ou 100 %) s'ajoute à l'assiette IS unique.
    const mereFilleDef = state.rules.find((r) => r.calculationType === 'MERE_FILLE_QPFC')
    const mereFilleRule = activeRules.find((r) => r.calculationType === 'MERE_FILLE_QPFC')
    const mereFilleDisabled = disabledRuleIds.some((id) => {
      const def = state.rules.find((r) => r.id === id)
      return def?.calculationType === 'MERE_FILLE_QPFC'
    })

    const minPct = mereFilleDef?.conditions?.[0]?.minHoldingPercent
    const minYrs = mereFilleDef?.conditions?.[0]?.minHoldingYears
    const applicable = Boolean(mereFilleRule)
    const qpfRate = mereFilleRule?.parameters?.qpfRate ?? 1
    const taxableShare = applicable ? qpfRate : 1
    const taxableBase = montantBrut * taxableShare
    const taxableSharePercent = Math.round(taxableShare * 1000) / 10
    const exemptPercent = Math.round((1 - taxableShare) * 1000) / 10

    let reason: string
    if (applicable) {
      reason = `Détention ${holdingPercent} %${minPct !== undefined ? ` (≥ ${minPct} %)` : ''} sur ${holdingYears} an(s) : exonération ${exemptPercent} %, QPFC ${taxableSharePercent} % (${formatEuros(taxableBase)}) intégrée à l'assiette IS de ${targetActor.name}`
    } else if (mereFilleDisabled) {
      reason = `Régime mère-fille désactivé manuellement : 100 % (${formatEuros(montantBrut)}) intégré à l'assiette IS de ${targetActor.name}`
    } else if (minPct !== undefined && holdingPercent < minPct) {
      reason = `Détention ${holdingPercent} % (< ${minPct} % requis) : 100 % (${formatEuros(montantBrut)}) intégré à l'assiette IS de ${targetActor.name}`
    } else if (minYrs !== undefined && holdingYears < minYrs) {
      reason = `Durée de détention ${holdingYears} an(s) (< ${minYrs} an(s) requis) : 100 % (${formatEuros(montantBrut)}) intégré à l'assiette IS de ${targetActor.name}`
    } else {
      reason = `Hors régime mère-fille : 100 % (${formatEuros(montantBrut)}) intégré à l'assiette IS de ${targetActor.name}`
    }

    mereFilleStatus = {
      applicable,
      holdingPercent,
      holdingYears,
      taxableSharePercent,
      taxableBase: Math.round(taxableBase),
      reason,
    }

    state.dividendsReceivedGrossByActor.set(
      targetActor.id,
      (state.dividendsReceivedGrossByActor.get(targetActor.id) ?? 0) + montantBrut,
    )
    state.dividendsTaxableByActor.set(
      targetActor.id,
      (state.dividendsTaxableByActor.get(targetActor.id) ?? 0) + taxableBase,
    )

    for (const rule of activeRules) {
      appliedRules.push({
        ruleId: rule.id,
        ruleTitle: rule.title,
        calculationType: rule.calculationType ?? 'MERE_FILLE_QPFC',
        taxDestination: 'NONE',
        amount: 0,
        trace: [reason],
        sourceLabel: rule.sourceLabel,
        sourceUrl: rule.sourceUrl,
        legiArticleId: rule.legiArticleId,
        validationStatus: rule.validationStatus,
      })
    }

    traceCalcul.push(reason)
    traceCalcul.push(
      `Aucun prélèvement isolé sur la flèche : l'IS est calculé globalement sur le résultat fiscal de ${targetActor.name}.`,
    )
  } else {
    for (const rule of activeRules) {
      // Dividendes au barème IR sur une personne : les prélèvements sociaux (taux lu sur la règle)
      // sont prélevés sur le flux, et la base imposable IR est cumulée dans le calcul IR global de la personne.
      const isPersonBaremeDividendRule =
        flow.flowType === 'DIVIDENDES' &&
        targetActor.actorType === 'Compte perso' &&
        rule.calculationType === 'PROGRESSIVE_BRACKETS' &&
        (rule.parameters?.socialLeviesRate !== undefined ||
          rule.parameters?.abatementRate !== undefined)

      if (isPersonBaremeDividendRule) {
        const psRate = rule.parameters?.socialLeviesRate ?? 0
        const abatementRate = rule.parameters?.abatementRate ?? 0
        const csgRate = rule.parameters?.deductibleCsgRate ?? 0
        const psAmount = Math.max(0, montantBrut * psRate)
        const csgDeductible = montantBrut * csgRate
        const irBase = Math.max(0, montantBrut * (1 - abatementRate) - csgDeductible)

        state.personBaremeDividendBaseByActor.set(
          targetActor.id,
          (state.personBaremeDividendBaseByActor.get(targetActor.id) ?? 0) + irBase,
        )

        const ruleTrace: string[] = []
        if (psRate > 0) {
          ruleTrace.push(
            `Prélèvements sociaux (${formatPercent(psRate)}) sur ${formatEuros(montantBrut)} = ${formatEuros(psAmount)}`,
          )
        }
        ruleTrace.push(
          `Assiette IR dividendes (abattement ${formatPercent(abatementRate)}${csgRate > 0 ? `, CSG déductible ${formatPercent(csgRate)}` : ''}) : ${formatEuros(irBase)} cumulée dans l'IR global de ${targetActor.name}`,
        )

        const dest = rule.taxDestination ?? 'ETAT_FISC'
        appliedRules.push({
          ruleId: rule.id,
          ruleTitle: rule.title,
          calculationType: 'PROGRESSIVE_BRACKETS',
          taxDestination: dest,
          amount: Math.round(psAmount),
          trace: ruleTrace,
          sourceLabel: rule.sourceLabel,
          sourceUrl: rule.sourceUrl,
          legiArticleId: rule.legiArticleId,
          validationStatus: rule.validationStatus,
        })
        traceCalcul.push(...ruleTrace)

        if (dest !== 'NONE' && psAmount > 0) {
          totalPrelevements += psAmount
          prelevements.push({
            ruleId: rule.id,
            ruleTitle: `${rule.title} (PS)`,
            destination: dest,
            amount: Math.round(psAmount),
            rateEffective: montantBrut > 0 ? psAmount / montantBrut : 0,
          })
          if (dest === 'URSSAF') state.totals.etatUrssaf += psAmount
          else state.totals.etatImpots += psAmount
        }
        continue
      }

      const evaluated = evaluateRuleFormula(rule, {
        base: montantBrut,
        holdingPercent,
        holdingYears,
        taxOption,
      })

      const levyAmount = Math.max(
        0,
        Math.min(montantBrut - totalPrelevements, evaluated.taxAmount),
      )
      const dest = rule.taxDestination ?? 'NONE'

      appliedRules.push({
        ruleId: rule.id,
        ruleTitle: rule.title,
        calculationType: evaluated.calculationType,
        taxDestination: dest,
        amount: Math.round(levyAmount),
        trace: evaluated.trace,
        sourceLabel: rule.sourceLabel,
        sourceUrl: rule.sourceUrl,
        legiArticleId: rule.legiArticleId,
        validationStatus: rule.validationStatus,
      })

      traceCalcul.push(...evaluated.trace)

      if (dest !== 'NONE' && levyAmount > 0) {
        totalPrelevements += levyAmount
        prelevements.push({
          ruleId: rule.id,
          ruleTitle: rule.title,
          destination: dest,
          amount: Math.round(levyAmount),
          rateEffective: montantBrut > 0 ? levyAmount / montantBrut : 0,
        })

        if (dest === 'URSSAF') {
          state.totals.etatUrssaf += levyAmount
        } else {
          state.totals.etatImpots += levyAmount
        }
      }
    }
  }

  const roundedBrut = Math.round(montantBrut)
  const roundedPrelevements = Math.round(totalPrelevements)
  const montantNetRecu = Math.max(0, roundedBrut - roundedPrelevements)
  traceCalcul.push(
    `Montant net reçu par ${targetActor.name} : ${formatEuros(montantNetRecu)} (prélèvements : ${formatEuros(roundedPrelevements)})`,
  )

  const sourceAcc = state.accountsByActorId[sourceActor.id]
  const targetAcc = state.accountsByActorId[targetActor.id]

  sourceAcc.sortiesBrutes += montantBrut
  targetAcc.entreesBrutes += montantBrut

  if (flow.flowType === 'CA') {
    state.totals.chiffreAffaires += montantBrut
  }

  if (flow.flowType === 'SALAIRE' && targetActor.actorType === 'Compte perso') {
    state.personSalaryNetBeforeIRByActor.set(
      targetActor.id,
      (state.personSalaryNetBeforeIRByActor.get(targetActor.id) ?? 0) + montantNetRecu,
    )
  }

  if (PRE_TAX_FLOW_TYPES.has(flow.flowType) && isCompanyActor(sourceActor)) {
    sourceAcc.chargesDeductibles += montantBrut
  }

  for (const levy of prelevements) {
    if (levy.destination === 'URSSAF') {
      targetAcc.cotisationsSociales += levy.amount
    } else if (targetActor.actorType === 'Compte perso') {
      targetAcc.impotRevenu += levy.amount
    } else {
      targetAcc.impotSocietes += levy.amount
    }
  }

  const result: FluxResult = {
    flowId: flow.id,
    sourceId: flow.sourceId,
    targetId: flow.targetId,
    flowType: flow.flowType,
    label: flow.label || FLOW_TYPE_META[flow.flowType].shortLabel,
    montantBrut: roundedBrut,
    montantNetRecu,
    prelevements,
    totalPrelevements: roundedPrelevements,
    appliedRules,
    matchedRuleIds: allMatchedRuleIds,
    disabledRuleIds,
    traceCalcul,
    mereFilleStatus,
  }

  state.fluxResults.push(result)
  return result
}

export function computeCompanyIS(
  state: SimulationExecutionState,
  actor: ActorNode,
  isRules: ExecutableFiscalRule[],
  distributableByActor: Map<string, number>,
): void {
  const acc = state.accountsByActorId[actor.id]
  const divGross = state.dividendsReceivedGrossByActor.get(actor.id) ?? 0
  const divTaxable = state.dividendsTaxableByActor.get(actor.id) ?? 0
  const operatingIncome = acc.entreesBrutes - divGross - acc.chargesDeductibles
  const resultatAvantIS = Math.max(0, operatingIncome + divTaxable)
  acc.resultatAvantIS = Math.round(resultatAvantIS)

  if (divGross > 0) {
    acc.traceIS.push(
      `Assiette IS : ${formatEuros(Math.max(0, operatingIncome))} (exploitation) + ${formatEuros(divTaxable)} (part imposable sur ${formatEuros(divGross)} de dividendes reçus) = ${formatEuros(resultatAvantIS)}`,
    )
  }

  if (actor.taxRegime === 'IS' && resultatAvantIS > 0) {
    const candidateIsRules = isRules.filter(
      (r) => !r.sourceActorTypes?.length || r.sourceActorTypes.includes(actor.actorType),
    )
    const activeIsRule = candidateIsRules.find(
      (r) => actor.ruleOverrides?.[r.id] !== false,
    )
    const allIsRulesExplicitlyDisabled =
      candidateIsRules.length > 0 && !activeIsRule

    if (allIsRulesExplicitlyDisabled) {
      acc.traceIS.push(`Calcul IS désactivé manuellement sur ${actor.name} : 0 €`)
      distributableByActor.set(
        actor.id,
        Math.max(0, acc.entreesBrutes - acc.chargesDeductibles),
      )
    } else if (activeIsRule) {
      const evalRes = evaluateRuleFormula(activeIsRule, {
        base: resultatAvantIS,
        holdingPercent: 0,
        holdingYears: 0,
        taxOption: state.defaultTaxOption,
      })
      const isAmount = Math.round(evalRes.taxAmount)
      acc.impotSocietes += isAmount
      acc.traceIS.push(...evalRes.trace)
      state.totals.etatImpots += isAmount
      distributableByActor.set(
        actor.id,
        Math.max(0, acc.entreesBrutes - acc.chargesDeductibles - isAmount),
      )
    } else {
      acc.traceIS.push(`Aucune règle IS active dans le catalogue pour ${actor.name}.`)
      distributableByActor.set(
        actor.id,
        Math.max(0, acc.entreesBrutes - acc.chargesDeductibles),
      )
    }
  } else {
    distributableByActor.set(
      actor.id,
      Math.max(0, acc.entreesBrutes - acc.chargesDeductibles),
    )
  }
}

export function computePersonGlobalIR(
  state: SimulationExecutionState,
  actor: ActorNode,
  irRules: ExecutableFiscalRule[],
): void {
  const acc = state.accountsByActorId[actor.id]
  const salaryNet = state.personSalaryNetBeforeIRByActor.get(actor.id) ?? 0
  const divBaremeBase = state.personBaremeDividendBaseByActor.get(actor.id) ?? 0
  if (salaryNet <= 0 && divBaremeBase <= 0) return

  const candidateIrRules = irRules.filter(
    (r) => !r.sourceActorTypes?.length || r.sourceActorTypes.includes(actor.actorType),
  )
  const activeIrRule = candidateIrRules.find(
    (r) => actor.ruleOverrides?.[r.id] !== false,
  )

  if (candidateIrRules.length > 0 && !activeIrRule) {
    acc.traceIR.push(`Calcul IR barème désactivé manuellement sur ${actor.name} : 0 €`)
    return
  }
  if (!activeIrRule) return

  const salaryAbatement = activeIrRule.parameters?.abatementRate ?? 0
  const brackets = activeIrRule.parameters?.brackets ?? []
  const salaryTaxable = Math.max(0, salaryNet * (1 - salaryAbatement))
  const totalTaxable = salaryTaxable + divBaremeBase

  if (salaryNet > 0) {
    acc.traceIR.push(
      `Salaire net imposable (${formatEuros(salaryNet)} après abattement ${formatPercent(salaryAbatement)}) : ${formatEuros(salaryTaxable)}`,
    )
  }
  if (divBaremeBase > 0) {
    acc.traceIR.push(`Dividendes au barème (base imposable IR) : ${formatEuros(divBaremeBase)}`)
  }
  if (salaryNet > 0 && divBaremeBase > 0) {
    acc.traceIR.push(`Revenu imposable cumulé : ${formatEuros(totalTaxable)}`)
  }

  const parts = Math.max(0.5, actor.fiscalParts ?? 1)
  const quotient = totalTaxable / parts
  const { total: irPerPart, lines } = evaluateProgressiveBrackets(quotient, brackets)
  const irAmount = Math.round(irPerPart * parts)

  if (parts !== 1) {
    acc.traceIR.push(`Quotient familial (${parts} parts) : ${formatEuros(quotient)} / part`)
  }
  acc.traceIR.push(...lines)
  acc.traceIR.push(`Impôt sur le revenu global (${parts} part${parts > 1 ? 's' : ''}) = ${formatEuros(irAmount)}`)

  acc.impotRevenu += irAmount
  state.totals.etatImpots += irAmount
  state.personGlobalIRByActor.set(actor.id, irAmount)
}
