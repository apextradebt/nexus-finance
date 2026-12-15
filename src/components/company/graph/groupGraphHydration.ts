import type { Connection } from '@xyflow/react'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
} from '../../../types/company'
import {
  buildStyledFlowEdge,
  computeDirectionalHandles,
  serializeGraphEdges,
  serializeGraphNodes,
  type ActorNodeType,
  type FlowEdgeData,
  type FlowEdgeType,
} from './graphHelpers'

interface HydrateGroupNodesParams {
  savedNodes: ArborescenceNode[]
  entities: CompanyEntity[]
  activeEntityId?: string
  simulationAmount: number
  isDark: boolean
  isSimulation: boolean
  selectEntity: (id?: string) => void
  onInspectActor: (id: string) => void
  onEditNode: (id: string) => void
}

export function hydrateGroupNodes({
  savedNodes,
  entities,
  activeEntityId,
  simulationAmount,
  isDark,
  isSimulation,
  selectEntity,
  onInspectActor,
  onEditNode,
}: HydrateGroupNodesParams): ActorNodeType[] {
  return savedNodes.map((sn) => {
    const linkedEntity = sn.entityId
      ? entities.find((e) => e.id === sn.entityId)
      : entities.find((e) => e.id === sn.id)

    const resolvedAmount =
      sn.id === 'client-input'
        ? simulationAmount
        : linkedEntity
          ? linkedEntity.revolutBalance
          : sn.amount

    return {
      id: sn.id,
      type: 'actor',
      position: sn.position,
      data: {
        label: linkedEntity ? linkedEntity.name : sn.label,
        category: sn.category,
        badge: sn.badge,
        amount: resolvedAmount,
        subtitle: sn.subtitle,
        tag: sn.tag,
        entityId: sn.entityId || linkedEntity?.id,
        taxRegime: sn.taxRegime,
        taxOption: sn.taxOption,
        fiscalParts: sn.fiscalParts,
        ruleIds: sn.ruleIds,
        ruleOverrides: sn.ruleOverrides,
        isDark,
        isActive: Boolean(linkedEntity && activeEntityId === linkedEntity.id),
        isSimulation,
        onSelect: () => {
          if (linkedEntity) selectEntity(linkedEntity.id)
          onInspectActor(sn.id)
        },
        onEdit: sn.id === 'client-input' ? undefined : () => onEditNode(sn.id),
      },
    }
  })
}

export function hydrateGroupEdges(
  savedEdges: ArborescenceEdge[],
  isDark: boolean,
  savedNodes: ArborescenceNode[] = [],
): FlowEdgeType[] {
  const posById = new Map(savedNodes.map((n) => [n.id, n.position]))
  const pairCounter = new Map<string, number>()

  return savedEdges.map((se) => {
    const key = `${se.source}->${se.target}`
    const parallelIndex = se.edgeKind === 'ownership' ? 0 : (pairCounter.get(key) ?? 0)
    if (se.edgeKind !== 'ownership') {
      pairCounter.set(key, parallelIndex + 1)
    }
    const routed = computeDirectionalHandles(
      posById.get(se.source),
      posById.get(se.target),
      parallelIndex,
    )
    return buildStyledFlowEdge({
      id: se.id,
      source: se.source,
      target: se.target,
      sourceHandle: se.sourceHandle || routed.sourceHandle,
      targetHandle: se.targetHandle || routed.targetHandle,
      isDark,
      config: {
        edgeKind: se.edgeKind,
        flowType: se.flowType,
        inputMode: se.inputMode,
        numericAmount: se.numericAmount,
        holdingPercent: se.holdingPercent,
        holdingYears: se.holdingYears,
        taxOption: se.taxOption,
        ruleOverrides: se.ruleOverrides,
        labelOffset: se.labelOffset,
        amount: se.amount,
        color: se.color,
        lineStyle: se.lineStyle,
        curveType: se.sourceHandle ? se.curveType : routed.curveType,
        animated: se.animated,
      },
    })
  })
}

export function decorateInteractiveEdges(
  edges: FlowEdgeType[],
  onLabelDragStop: (edgeId: string, offset: { x: number; y: number } | undefined) => void,
  onPillClick: (edgeId: string) => void,
): FlowEdgeType[] {
  return edges.map((edge) =>
    edge.data
      ? {
          ...edge,
          data: {
            ...edge.data,
            onLabelDragStop,
            onPillClick,
          },
        }
      : edge,
  )
}

export function resolveModalLinkContext(
  nodes: ActorNodeType[],
  edges: FlowEdgeType[],
  pendingConnection: Connection | null,
  editingEdgeId: string | null,
) {
  const serialized = serializeGraphNodes(nodes)
  if (pendingConnection?.source && pendingConnection?.target) {
    const sourceNode = serialized.find((n) => n.id === pendingConnection.source)
    const targetNode = serialized.find((n) => n.id === pendingConnection.target)
    if (sourceNode && targetNode) {
      return { sourceNode, targetNode, initialEdge: null }
    }
  }
  if (editingEdgeId) {
    const ed = serializeGraphEdges(edges).find((e) => e.id === editingEdgeId)
    if (ed) {
      const sourceNode = serialized.find((n) => n.id === ed.source)
      const targetNode = serialized.find((n) => n.id === ed.target)
      if (sourceNode && targetNode) {
        return { sourceNode, targetNode, initialEdge: ed }
      }
    }
  }
  return null
}

export function buildSchemaStyledEdge(
  id: string,
  source: string,
  target: string,
  sourceHandle: string | null | undefined,
  targetHandle: string | null | undefined,
  config: FlowEdgeData,
  isDark: boolean,
): FlowEdgeType {
  return buildStyledFlowEdge({
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
    config,
    isDark,
    labelOverride: config.amount
      ? `${config.flowType} • ${config.amount}`
      : config.flowType,
    strokeWidth: 2.5,
    arrowSize: 18,
    borderRadius: 12,
  })
}
