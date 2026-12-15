import type { ArborescenceEdge, ArborescenceNode, CompanyEntity } from '../types/company'
import {
  FLOW_TYPE_META,
  type ActorKind,
  type ActorNode,
  type ExecutableFiscalRule,
  type FlowEdge,
  type OwnershipEdge,
  type ScenarioParams,
  type SelectableFlowType,
  type SimulationInput,
} from './types'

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
        n.taxRegime ??
        (actorType === 'Compte perso' ||
        (entity?.taxRegime && entity.taxRegime.toUpperCase() === 'IR')
          ? 'IR'
          : 'IS')

      return {
        id: n.id,
        name: entity?.name ?? n.label,
        actorType,
        category: n.category,
        taxRegime,
        baseBalance: entity?.revolutBalance ?? n.amount ?? 0,
        entityId: entity?.id ?? n.entityId,
        taxOption: n.taxOption,
        fiscalParts: n.fiscalParts,
        ruleIds: n.ruleIds,
        ruleOverrides: n.ruleOverrides,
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
