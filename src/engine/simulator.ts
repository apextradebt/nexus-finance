import { formatEuros, formatPercent } from './format'
import {
  POST_TAX_FLOW_TYPES,
  PRE_TAX_FLOW_TYPES,
  computeCompanyIS,
  computePersonGlobalIR,
  evaluateRuleFormula,
  executeSingleFlow,
  isCompanyActor,
  type SimulationExecutionState,
} from './ruleExecutor'
import {
  ETAT_NODE_ID,
  type ActorAccount,
  type ActorNode,
  type OwnershipEdge,
  type SimulationInput,
  type SimulationResult,
} from './types'

export {
  inferFlowTypeFromLegacyLabel,
  inferActorKind,
  buildSimulationInputFromArborescence,
} from './arborescenceAdapter'
export { evaluateRuleFormula, formatEuros, formatPercent }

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
    traceIR: [],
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
  const ownershipMap = new Map<string, OwnershipEdge>()
  for (const own of input.ownershipEdges) {
    ownershipMap.set(`${own.ownerId}->${own.targetId}`, own)
  }

  const getOwnership = (targetActorId: string, sourceActorId: string) => {
    const direct = ownershipMap.get(`${targetActorId}->${sourceActorId}`)
    if (direct) {
      return { holdingPercent: direct.holdingPercent, holdingYears: direct.holdingYears }
    }
    return { holdingPercent: 0, holdingYears: 0 }
  }

  const state: SimulationExecutionState = {
    actorMap,
    accountsByActorId,
    rules: input.rules,
    defaultTaxOption,
    getOwnership,
    dividendsReceivedGrossByActor: new Map<string, number>(),
    dividendsTaxableByActor: new Map<string, number>(),
    personSalaryNetBeforeIRByActor: new Map<string, number>(),
    personBaremeDividendBaseByActor: new Map<string, number>(),
    personGlobalIRByActor: new Map<string, number>(),
    fluxResults: [],
    totals: {
      etatImpots: 0,
      etatUrssaf: 0,
      chiffreAffaires: 0,
    },
  }

  // PASSE 1 (Priorité 10) : Chiffre d'affaires entrant (CA)
  const caFlows = input.flowEdges.filter((f) => f.flowType === 'CA')
  for (const flow of caFlows) {
    const gross =
      flow.inputMode === 'FIXED' && flow.amount > 0
        ? flow.amount
        : input.scenario?.globalRevenue ?? flow.amount
    executeSingleFlow(state, flow, gross)
  }

  // PASSE 2 (Priorité 20) : Salaires, Management Fees, Loyers (déductibles IS)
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
    executeSingleFlow(state, flow, gross)
  }

  // PASSES 3 & 4 (Topologique) : IS unique par société + Flux post-IS (Dividendes...)
  const isRules = input.rules
    .filter((r) => r.executable && r.flowTypes?.includes('IS'))
    .sort((a, b) => (a.executionPriority ?? 30) - (b.executionPriority ?? 30))

  const distributableByActor = new Map<string, number>()
  const distributedFromActor = new Map<string, number>()
  const isComputedActors = new Set<string>()
  const processedPostTaxFlows = new Set<string>()

  const postTaxFlows = input.flowEdges.filter((f) => POST_TAX_FLOW_TYPES.has(f.flowType))
  const companyActors = input.actors.filter((a) => isCompanyActor(a))
  const maxWaves = companyActors.length + postTaxFlows.length + 2

  for (let wave = 0; wave < maxWaves; wave++) {
    let progressed = false

    for (const actor of companyActors) {
      if (isComputedActors.has(actor.id)) continue
      const hasPendingIncomingCompanyDividend = postTaxFlows.some(
        (f) =>
          !processedPostTaxFlows.has(f.id) &&
          f.flowType === 'DIVIDENDES' &&
          f.targetId === actor.id &&
          isCompanyActor(actorMap.get(f.sourceId) as ActorNode),
      )
      if (!hasPendingIncomingCompanyDividend) {
        computeCompanyIS(state, actor, isRules, distributableByActor)
        isComputedActors.add(actor.id)
        progressed = true
      }
    }

    for (const flow of postTaxFlows) {
      if (processedPostTaxFlows.has(flow.id)) continue
      const sourceActor = actorMap.get(flow.sourceId)
      if (!sourceActor) {
        processedPostTaxFlows.add(flow.id)
        continue
      }
      if (isCompanyActor(sourceActor) && !isComputedActors.has(sourceActor.id)) {
        continue
      }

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

      const res = executeSingleFlow(state, flow, gross)
      processedPostTaxFlows.add(flow.id)
      progressed = true
      if (res) {
        distributedFromActor.set(flow.sourceId, alreadyDistributed + res.montantBrut)
      }
    }

    if (!progressed) {
      const remainingCompany = companyActors.find((a) => !isComputedActors.has(a.id))
      if (remainingCompany) {
        computeCompanyIS(state, remainingCompany, isRules, distributableByActor)
        isComputedActors.add(remainingCompany.id)
      } else {
        break
      }
    }

    if (
      isComputedActors.size === companyActors.length &&
      processedPostTaxFlows.size === postTaxFlows.length
    ) {
      break
    }
  }

  // PASSE 5 (Priorité 60) : IR progressif global par personne physique (salaires + dividendes au barème)
  const irRules = input.rules
    .filter((r) => r.executable && r.flowTypes?.includes('IR_GLOBAL'))
    .sort((a, b) => (a.executionPriority ?? 60) - (b.executionPriority ?? 60))

  for (const actor of input.actors) {
    if (actor.actorType === 'Compte perso') {
      computePersonGlobalIR(state, actor, irRules)
    }
  }

  // AGRÉGATION FINALE DES COMPTES & KPIS
  let revenuNetTotal = 0

  for (const actor of input.actors) {
    const acc = accountsByActorId[actor.id]
    const netIn = state.fluxResults
      .filter((f) => f.targetId === actor.id)
      .reduce((sum, f) => sum + f.montantNetRecu, 0)
    const grossOut = state.fluxResults
      .filter((f) => f.sourceId === actor.id)
      .reduce((sum, f) => sum + f.montantBrut, 0)

    if (actor.actorType === 'Client') {
      acc.resultatNet = 0
      acc.tresorerieNette = Math.round(grossOut)
    } else if (actor.actorType === 'Compte perso') {
      const irGlobal = state.personGlobalIRByActor.get(actor.id) ?? 0
      acc.resultatNet = Math.max(0, Math.round(netIn - irGlobal))
      acc.tresorerieNette = acc.resultatNet
      revenuNetTotal += acc.resultatNet
    } else {
      const treso = Math.round(netIn - grossOut - acc.impotSocietes)
      acc.resultatNet = treso
      acc.tresorerieNette = treso
    }
  }

  const totalImpotsEtCotisations = Math.round(state.totals.etatImpots + state.totals.etatUrssaf)
  const baseEffectif =
    state.totals.chiffreAffaires > 0
      ? state.totals.chiffreAffaires
      : state.fluxResults.reduce((sum, f) => sum + f.montantBrut, 0)
  const tauxEffectifGlobal =
    baseEffectif > 0 ? totalImpotsEtCotisations / baseEffectif : 0

  return {
    fluxResults: state.fluxResults,
    accountsByActorId,
    etatNode: {
      id: ETAT_NODE_ID,
      impots: Math.round(state.totals.etatImpots),
      urssaf: Math.round(state.totals.etatUrssaf),
      total: totalImpotsEtCotisations,
    },
    kpis: {
      chiffreAffairesTotal: Math.round(state.totals.chiffreAffaires),
      revenuNetTotal: Math.round(revenuNetTotal),
      totalImpotsEtCotisations,
      tauxEffectifGlobal,
    },
  }
}
