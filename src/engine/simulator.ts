import type { ArborescenceEdge, ArborescenceNode, CompanyEntity } from '../types/company'
import { formatEuros, formatPercent } from './format'
import { evaluateRuleFormula } from './formulaEvaluator'
import { matchRulesForFlow } from './ruleMatcher'
import {
  ETAT_NODE_ID,
  FLOW_TYPE_META,
  type ActorAccount,
  type ActorKind,
  type ActorNode,
  type AppliedRuleTrace,
  type ExecutableFiscalRule,
  type FlowEdge,
  type FluxContext,
  type FluxResult,
  type OwnershipEdge,
  type ScenarioParams,
  type SelectableFlowType,
  type SimulationInput,
  type SimulationResult,
  type TaxLevy,
} from './types'

const PRE_TAX_FLOW_TYPES = new Set<SelectableFlowType>([
  'SALAIRE',
  'MANAGEMENT_FEES',
  'LOYER',
])

const POST_TAX_FLOW_TYPES = new Set<SelectableFlowType>([
  'DIVIDENDES',
  'REINVESTISSEMENT',
  'PRET_INTRAGROUPE',
])

function isCompanyActor(actor: ActorNode): boolean {
  return (
    actor.actorType === 'SAS' ||
    actor.actorType === 'Holding' ||
    actor.actorType === 'SARL' ||
    actor.actorType === 'EURL' ||
    actor.actorType === 'SCI'
  )
}

function createEmptyAccount(actor: ActorNode): ActorAccount {
  return {
    actorId: actor.id,
    name: actor.name,
    actorType: actor.actorType,
    category: actor.category,
    taxRegime: actor.taxRegime,
    entreesBrutes: 0,
    sortiesBrutes: 0,
    chargesDeductibles: 0,
    resultatAvantIS: 0,
    impotSocietes: 0,
    cotisationsSociales: 0,
    impotRevenu: 0,
    resultatNet: 0,
    tresorerieNette: 0,
    traceIS: [],
  }
}

/**
 * Exécute la simulation financière complète sur le graphe métier (Acteurs + Détention + Flux + Règles).
 * Fonction 100 % pure, déterministe, sans dépendance React.
 */
export function runSimulation(input: SimulationInput): SimulationResult {
  const actorMap = new Map<string, ActorNode>()
  const accountsByActorId: Record<string, ActorAccount> = {}

  for (const actor of input.actors) {
    actorMap.set(actor.id, actor)
    accountsByActorId[actor.id] = createEmptyAccount(actor)
  }

  const defaultTaxOption = input.scenario?.defaultTaxOption ?? 'PFU'
  const fluxResults: FluxResult[] = []
  let totalEtatImpots = 0
  let totalEtatUrssaf = 0
  let chiffreAffairesTotal = 0

  // Map des liens de détention : key = `${ownerId}->${targetId}`
  const ownershipMap = new Map<string, OwnershipEdge>()
  for (const own of input.ownershipEdges) {
    ownershipMap.set(`${own.ownerId}->${own.targetId}`, own)
  }

  const getOwnership = (targetActorId: string, sourceActorId: string) => {
    // Dans un flux de dividendes Filiale (source) -> Holding (target), le propriétaire est `target` qui détient `source`
    const direct = ownershipMap.get(`${targetActorId}->${sourceActorId}`)
    if (direct) {
      return { holdingPercent: direct.holdingPercent, holdingYears: direct.holdingYears }
    }
    const reverse = ownershipMap.get(`${sourceActorId}->${targetActorId}`)
    if (reverse) {
      return { holdingPercent: reverse.holdingPercent, holdingYears: reverse.holdingYears }
    }
    return { holdingPercent: 0, holdingYears: 0 }
  }

  const executeSingleFlow = (flow: FlowEdge, resolvedGross: number): FluxResult | null => {
    const sourceActor = actorMap.get(flow.sourceId)
    const targetActor = actorMap.get(flow.targetId)
    if (!sourceActor || !targetActor) return null

    const montantBrut = Math.max(0, resolvedGross)
    const { holdingPercent, holdingYears } = getOwnership(flow.targetId, flow.sourceId)
    const taxOption = flow.taxOption ?? defaultTaxOption

    const ctx: FluxContext = {
      flow,
      montantBrut,
      sourceActor,
      targetActor,
      holdingPercent,
      holdingYears,
      taxOption,
    }

    const { activeRules, disabledRuleIds, allMatchedRuleIds } = matchRulesForFlow(
      ctx,
      input.rules,
    )

    const prelevements: TaxLevy[] = []
    const appliedRules: AppliedRuleTrace[] = []
    const traceCalcul: string[] = [
      `Flux ${FLOW_TYPE_META[flow.flowType].label} (${sourceActor.name} → ${targetActor.name}) : montant brut ${formatEuros(montantBrut)}`,
    ]

    let totalPrelevements = 0

    for (const rule of activeRules) {
      const evaluated = evaluateRuleFormula(rule, {
        base: montantBrut,
        holdingPercent,
        holdingYears,
        taxOption,
      })

      const levyAmount = Math.max(0, Math.min(montantBrut - totalPrelevements, evaluated.taxAmount))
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
          totalEtatUrssaf += levyAmount
        } else {
          totalEtatImpots += levyAmount
        }
      }
    }

    const roundedBrut = Math.round(montantBrut)
    const roundedPrelevements = Math.round(totalPrelevements)
    const montantNetRecu = Math.max(0, roundedBrut - roundedPrelevements)
    traceCalcul.push(
      `Montant net reçu par ${targetActor.name} : ${formatEuros(montantNetRecu)} (prélèvements : ${formatEuros(roundedPrelevements)})`,
    )

    const sourceAcc = accountsByActorId[sourceActor.id]
    const targetAcc = accountsByActorId[targetActor.id]

    sourceAcc.sortiesBrutes += montantBrut
    targetAcc.entreesBrutes += montantBrut

    if (flow.flowType === 'CA') {
      chiffreAffairesTotal += montantBrut
    }

    if (PRE_TAX_FLOW_TYPES.has(flow.flowType) && isCompanyActor(sourceActor)) {
      sourceAcc.chargesDeductibles += montantBrut
    }

    // Imputation des prélèvements sur les comptes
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
    }

    fluxResults.push(result)
    return result
  }

  // =========================================================================
  // PASSE 1 (Priorité 10) : Chiffre d'affaires entrant (CA)
  // =========================================================================
  const caFlows = input.flowEdges.filter((f) => f.flowType === 'CA')
  for (const flow of caFlows) {
    const gross =
      flow.inputMode === 'FIXED' && flow.amount > 0
        ? flow.amount
        : input.scenario?.globalRevenue ?? flow.amount
    executeSingleFlow(flow, gross)
  }

  // =========================================================================
  // PASSE 2 (Priorité 20) : Salaires, Management Fees, Loyers (déductibles IS)
  // =========================================================================
  const preTaxFlows = input.flowEdges.filter((f) => PRE_TAX_FLOW_TYPES.has(f.flowType))
  for (const flow of preTaxFlows) {
    const sourceAcc = accountsByActorId[flow.sourceId]
    let gross = flow.amount
    if (flow.inputMode === 'PERCENT_OF_PROFIT' && sourceAcc) {
      const available = Math.max(0, sourceAcc.entreesBrutes - sourceAcc.chargesDeductibles)
      gross = available * (Math.min(100, Math.max(0, flow.amount)) / 100)
    } else if (flow.inputMode === 'RESIDUAL' && sourceAcc) {
      gross = Math.max(0, sourceAcc.entreesBrutes - sourceAcc.chargesDeductibles)
    }
    executeSingleFlow(flow, gross)
  }

  // =========================================================================
  // PASSE 3 (Priorité 30) : Calcul automatique de l'IS sur les sociétés à l'IS
  // =========================================================================
  const isRules = input.rules
    .filter((r) => r.executable && r.flowTypes?.includes('IS'))
    .sort((a, b) => (a.executionPriority ?? 30) - (b.executionPriority ?? 30))

  const distributableByActor = new Map<string, number>()

  for (const actor of input.actors) {
    const acc = accountsByActorId[actor.id]
    if (!isCompanyActor(actor)) continue

    const resultatAvantIS = Math.max(0, acc.entreesBrutes - acc.chargesDeductibles)
    acc.resultatAvantIS = Math.round(resultatAvantIS)

    if (actor.taxRegime === 'IS' && resultatAvantIS > 0) {
      const matchingIsRule = isRules.find(
        (r) =>
          !r.sourceActorTypes?.length || r.sourceActorTypes.includes(actor.actorType),
      )

      if (matchingIsRule) {
        const evalRes = evaluateRuleFormula(matchingIsRule, {
          base: resultatAvantIS,
          holdingPercent: 0,
          holdingYears: 0,
          taxOption: defaultTaxOption,
        })
        const isAmount = Math.round(evalRes.taxAmount)
        acc.impotSocietes += isAmount
        acc.traceIS.push(...evalRes.trace)
        totalEtatImpots += isAmount
        distributableByActor.set(actor.id, Math.max(0, resultatAvantIS - isAmount))
      } else {
        // Repli IS légal 15 % jusqu'à 42 500 € puis 25 %
        const trancheReduite = Math.min(resultatAvantIS, 42500)
        const trancheNormale = Math.max(0, resultatAvantIS - 42500)
        const isAmount = Math.round(trancheReduite * 0.15 + trancheNormale * 0.25)
        acc.impotSocietes += isAmount
        acc.traceIS.push(
          `IS 15 % sur ${formatEuros(trancheReduite)} = ${formatEuros(trancheReduite * 0.15)}`,
        )
        if (trancheNormale > 0) {
          acc.traceIS.push(
            `IS 25 % sur ${formatEuros(trancheNormale)} = ${formatEuros(trancheNormale * 0.25)}`,
          )
        }
        totalEtatImpots += isAmount
        distributableByActor.set(actor.id, Math.max(0, resultatAvantIS - isAmount))
      }
    } else {
      distributableByActor.set(actor.id, resultatAvantIS)
    }
  }

  // =========================================================================
  // PASSE 4 (Priorité 40-50) : Dividendes, Réinvestissement, Prêts intragroupe
  // On ordonne les flux post-IS par topologie simple (sociétés -> holdings -> personnes)
  // =========================================================================
  const postTaxFlows = input.flowEdges
    .filter((f) => POST_TAX_FLOW_TYPES.has(f.flowType))
    .sort((a, b) => {
      const targetA = actorMap.get(a.targetId)
      const targetB = actorMap.get(b.targetId)
      const rank = (kind?: ActorKind) =>
        kind === 'Holding' ? 1 : kind === 'SCI' ? 2 : kind === 'Compte perso' ? 3 : 0
      return rank(targetA?.actorType) - rank(targetB?.actorType)
    })

  const distributedFromActor = new Map<string, number>()

  for (const flow of postTaxFlows) {
    const sourceActor = actorMap.get(flow.sourceId)
    if (!sourceActor) continue

    const baseDistributable = distributableByActor.get(flow.sourceId) ?? 0
    const alreadyDistributed = distributedFromActor.get(flow.sourceId) ?? 0
    const remainingDistributable = Math.max(0, baseDistributable - alreadyDistributed)

    let gross = flow.amount
    if (flow.inputMode === 'PERCENT_OF_PROFIT') {
      gross = baseDistributable * (Math.min(100, Math.max(0, flow.amount)) / 100)
      gross = Math.min(gross, remainingDistributable)
    } else if (flow.inputMode === 'RESIDUAL') {
      gross = remainingDistributable
    }

    const res = executeSingleFlow(flow, gross)
    if (res) {
      distributedFromActor.set(flow.sourceId, alreadyDistributed + res.montantBrut)
      // Si la cible est une Holding ou société, son net reçu vient enrichir sa capacité distribuable
      if (actorMap.get(flow.targetId) && isCompanyActor(actorMap.get(flow.targetId)!)) {
        const currentTargetDist = distributableByActor.get(flow.targetId) ?? 0
        distributableByActor.set(flow.targetId, currentTargetDist + res.montantNetRecu)
      }
    }
  }

  // =========================================================================
  // AGRÉGATION FINALE DES COMPTES & KPIS
  // =========================================================================
  let revenuNetTotal = 0

  for (const actor of input.actors) {
    const acc = accountsByActorId[actor.id]
    const netIn = fluxResults
      .filter((f) => f.targetId === actor.id)
      .reduce((sum, f) => sum + f.montantNetRecu, 0)
    const grossOut = fluxResults
      .filter((f) => f.sourceId === actor.id)
      .reduce((sum, f) => sum + f.montantBrut, 0)

    if (actor.actorType === 'Client') {
      acc.resultatNet = 0
      acc.tresorerieNette = -Math.round(grossOut)
    } else if (actor.actorType === 'Compte perso') {
      acc.resultatNet = Math.round(netIn)
      acc.tresorerieNette = Math.round(netIn)
      revenuNetTotal += acc.resultatNet
    } else {
      // Société / Holding / SCI : entrées nettes - sorties brutes - IS propre (hors IS déjà déduit sur flux entrant)
      const isSurFluxEntrant = fluxResults
        .filter((f) => f.targetId === actor.id)
        .reduce(
          (sum, f) =>
            sum +
            f.prelevements
              .filter((p) => p.destination === 'ETAT_FISC')
              .reduce((s, p) => s + p.amount, 0),
          0,
        )
      const isPropre = Math.max(0, acc.impotSocietes - isSurFluxEntrant)
      const treso = Math.round(netIn - grossOut - isPropre)
      acc.resultatNet = treso
      acc.tresorerieNette = treso
    }
  }

  const totalImpotsEtCotisations = Math.round(totalEtatImpots + totalEtatUrssaf)
  const baseEffectif =
    chiffreAffairesTotal > 0
      ? chiffreAffairesTotal
      : fluxResults.reduce((sum, f) => sum + f.montantBrut, 0)
  const tauxEffectifGlobal =
    baseEffectif > 0 ? totalImpotsEtCotisations / baseEffectif : 0

  return {
    fluxResults,
    accountsByActorId,
    etatNode: {
      id: ETAT_NODE_ID,
      impots: Math.round(totalEtatImpots),
      urssaf: Math.round(totalEtatUrssaf),
      total: totalImpotsEtCotisations,
    },
    kpis: {
      chiffreAffairesTotal: Math.round(chiffreAffairesTotal),
      revenuNetTotal: Math.round(revenuNetTotal),
      totalImpotsEtCotisations,
      tauxEffectifGlobal,
    },
  }
}

/**
 * Convertit un ancien libellé libre d'arête `.arborescence.json` en `SelectableFlowType` typé.
 */
export function inferFlowTypeFromLegacyLabel(label: string): SelectableFlowType {
  const norm = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (norm === 'ca' || norm.includes('chiffre') || norm.includes('client') || norm.includes('gain')) {
    return 'CA'
  }
  if (norm === 'salaire' || norm.includes('salaire') || norm.includes('remuneration')) {
    return 'SALAIRE'
  }
  if (norm === 'dividendes' || norm.includes('dividende')) {
    return 'DIVIDENDES'
  }
  if (norm === 'management_fees' || norm.includes('management') || norm.includes('fee')) {
    return 'MANAGEMENT_FEES'
  }
  if (norm === 'loyer' || norm.includes('loyer')) {
    return 'LOYER'
  }
  if (norm === 'reinvestissement' || norm.includes('reinvest')) {
    return 'REINVESTISSEMENT'
  }
  if (norm === 'pret_intragroupe' || norm.includes('pret') || norm.includes('tresorerie')) {
    return 'PRET_INTRAGROUPE'
  }
  return 'DIVIDENDES'
}

export function inferActorKind(
  node: ArborescenceNode,
  entity?: CompanyEntity,
): ActorKind {
  if (entity) return entity.type
  if (node.category === 'client') return 'Client'
  if (node.category === 'person') return 'Compte perso'
  if (node.category === 'holding') return 'Holding'
  if (node.category === 'asset') return 'SCI'
  if (node.category === 'etat') return 'Etat'
  return 'SAS'
}

/**
 * Construit un `SimulationInput` prêt pour `runSimulation()` à partir des nœuds/arêtes
 * persistés dans `.arborescence.json` sur Nextcloud et des entités entreprises.
 */
export function buildSimulationInputFromArborescence(
  nodes: ArborescenceNode[],
  edges: ArborescenceEdge[],
  entities: CompanyEntity[],
  rules: ExecutableFiscalRule[],
  scenario: ScenarioParams,
): SimulationInput {
  const entityById = new Map(entities.map((e) => [e.id, e]))

  const actors: ActorNode[] = nodes
    .filter((n) => n.category !== 'etat')
    .map((n) => {
      const entity = entityById.get(n.entityId ?? n.id)
      const actorType = inferActorKind(n, entity)
      const taxRegime: 'IS' | 'IR' =
        actorType === 'Compte perso' ||
        (entity?.taxRegime && entity.taxRegime.toUpperCase() === 'IR')
          ? 'IR'
          : 'IS'

      return {
        id: n.id,
        name: entity?.name ?? n.label,
        actorType,
        category: n.category,
        taxRegime,
        baseBalance: entity?.revolutBalance ?? n.amount ?? 0,
        entityId: entity?.id ?? n.entityId,
      }
    })

  const ownershipEdges: OwnershipEdge[] = []
  const flowEdges: FlowEdge[] = []

  // Inférer aussi les liens de détention depuis entity.parentEntityId si non déclarés explicitement
  const explicitOwnershipPairs = new Set<string>()

  for (const edge of edges) {
    if (edge.edgeKind === 'ownership') {
      explicitOwnershipPairs.add(`${edge.source}->${edge.target}`)
      ownershipEdges.push({
        id: edge.id,
        ownerId: edge.source,
        targetId: edge.target,
        holdingPercent: edge.holdingPercent ?? 100,
        holdingYears: edge.holdingYears ?? 2,
      })
      continue
    }

    const flowType = inferFlowTypeFromLegacyLabel(edge.flowType)
    const parsedNumeric =
      typeof edge.numericAmount === 'number'
        ? edge.numericAmount
        : Number(String(edge.amount ?? '').replace(/[^\d.-]/g, '')) || 0

    const defaultInputMode =
      edge.inputMode ??
      (flowType === 'DIVIDENDES' && parsedNumeric === 0 ? 'RESIDUAL' : 'FIXED')

    flowEdges.push({
      id: edge.id,
      sourceId: edge.source,
      targetId: edge.target,
      flowType,
      inputMode: defaultInputMode,
      amount:
        flowType === 'CA' && parsedNumeric === 0
          ? scenario.globalRevenue ?? 100000
          : parsedNumeric,
      taxOption: edge.taxOption,
      ruleOverrides: edge.ruleOverrides,
      label: FLOW_TYPE_META[flowType].shortLabel,
    })
  }

  for (const actor of actors) {
    const entity = actor.entityId ? entityById.get(actor.entityId) : undefined
    if (entity?.parentEntityId) {
      const parentActor = actors.find(
        (a) => a.id === entity.parentEntityId || a.entityId === entity.parentEntityId,
      )
      if (parentActor && !explicitOwnershipPairs.has(`${parentActor.id}->${actor.id}`)) {
        ownershipEdges.push({
          id: `own-inferred-${parentActor.id}-${actor.id}`,
          ownerId: parentActor.id,
          targetId: actor.id,
          holdingPercent: 100,
          holdingYears: 2,
        })
      }
    }
  }

  return {
    actors,
    ownershipEdges,
    flowEdges,
    rules,
    scenario,
  }
}

export { formatEuros, formatPercent }
