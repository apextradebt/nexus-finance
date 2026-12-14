import { MarkerType, type Edge, type Node } from '@xyflow/react'
import {
  ETAT_NODE_ID,
  FLOW_TYPE_META,
  formatEuros,
  inferFlowTypeFromLegacyLabel,
  type FlowInputMode,
} from '../../../engine'
import type {
  ActorCategory,
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
  EdgeCurveType,
  EdgeStyleType,
} from '../../../types/company'

export interface ActorNodeData extends Record<string, unknown> {
  label: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  tag?: string
  entityId?: string
  taxOption?: 'PFU' | 'BAREME'
  isDark: boolean
  isActive?: boolean
  isSimulation?: boolean
  showFooter?: boolean
  onSelect?: () => void
  onEdit?: () => void
}

export interface FlowEdgeData extends Record<string, unknown> {
  edgeKind?: 'flow' | 'ownership'
  flowType: string
  inputMode?: FlowInputMode
  numericAmount?: number
  holdingPercent?: number
  holdingYears?: number
  taxOption?: 'PFU' | 'BAREME'
  ruleOverrides?: Record<string, boolean>
  amount?: string
  color: string
  lineStyle: EdgeStyleType
  curveType: EdgeCurveType
  animated: boolean
  inspectActorId?: string
}

export type ActorNodeType = Node<ActorNodeData, 'actor' | 'schemaNode'>
export type FlowEdgeType = Edge<FlowEdgeData>

export const SCHEMA_FLOW_PRESETS = [
  { id: 'gain', label: 'Encaissements', color: '#10B981', style: 'solid' as EdgeStyleType, animated: true },
  { id: 'rentree', label: 'Flux interne', color: '#3B82F6', style: 'dashed' as EdgeStyleType, animated: true },
  { id: 'depense', label: 'Dépenses', color: '#EF4444', style: 'solid' as EdgeStyleType, animated: false },
  { id: 'remuneration', label: 'Rémunération', color: '#8B5CF6', style: 'dotted' as EdgeStyleType, animated: true },
  { id: 'reinvest', label: 'Investissement', color: '#F59E0B', style: 'dashed' as EdgeStyleType, animated: true },
  { id: 'prestation', label: 'Prestation / Service', color: '#6366F1', style: 'solid' as EdgeStyleType, animated: true },
] as const

export const SCHEMA_COLOR_SWATCHES = [
  '#10B981',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#64748B',
] as const

export const getStrokeDasharray = (style: EdgeStyleType): string | undefined => {
  if (style === 'dashed') return '6 6'
  if (style === 'dotted') return '2 4'
  return undefined
}

export function formatEditionEdgeLabel(config: FlowEdgeData): string {
  if (config.edgeKind === 'ownership') {
    return `Détention • ${config.holdingPercent ?? 0} %`
  }
  const ft = inferFlowTypeFromLegacyLabel(config.flowType)
  const shortLabel = FLOW_TYPE_META[ft]?.shortLabel ?? config.flowType
  if (config.inputMode === 'FIXED' && config.numericAmount) {
    return `${shortLabel} • ${formatEuros(config.numericAmount)}`
  }
  if (config.inputMode === 'PERCENT_OF_PROFIT' && config.numericAmount) {
    return `${shortLabel} • ${config.numericAmount} %`
  }
  return shortLabel
}

export function buildStyledFlowEdge(params: {
  id: string
  source: string
  target: string
  sourceHandle?: string | null
  targetHandle?: string | null
  config: FlowEdgeData
  isDark: boolean
  labelOverride?: string
  strokeWidth?: number
  opacity?: number
  arrowSize?: number
  borderRadius?: number
}): FlowEdgeType {
  const {
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
    config,
    isDark,
    labelOverride,
    strokeWidth = 2.2,
    opacity = 1,
    arrowSize = 16,
    borderRadius = 10,
  } = params

  return {
    id,
    source,
    target,
    sourceHandle: sourceHandle || undefined,
    targetHandle: targetHandle || undefined,
    type: config.curveType,
    animated: config.animated,
    label: labelOverride ?? formatEditionEdgeLabel(config),
    labelStyle: {
      fill: isDark ? '#F8FAFC' : '#1E293B',
      fontWeight: 600,
      fontSize: 11,
    },
    labelBgStyle: {
      fill: isDark ? '#0F172A' : '#FFFFFF',
      fillOpacity: 0.92,
      stroke: config.color,
      strokeWidth: 1,
    },
    labelBgPadding: [8, 4],
    labelBgBorderRadius: borderRadius,
    style: {
      stroke: config.color,
      strokeWidth,
      strokeDasharray: getStrokeDasharray(config.lineStyle),
      opacity,
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: config.color,
      width: arrowSize,
      height: arrowSize,
    },
    data: config,
  }
}

export function serializeGraphNodes(rfNodes: ActorNodeType[]): ArborescenceNode[] {
  return rfNodes
    .filter((n) => n.id !== ETAT_NODE_ID)
    .map((n) => ({
      id: n.id,
      position: {
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      },
      label: n.data.label,
      category: n.data.category,
      badge: n.data.badge,
      amount: n.data.amount,
      subtitle: n.data.subtitle,
      tag: n.data.tag,
      entityId: n.data.entityId,
      taxOption: n.data.taxOption,
    }))
}

export function serializeGraphEdges(rfEdges: FlowEdgeType[]): ArborescenceEdge[] {
  return rfEdges
    .filter((e) => !e.id.startsWith('sim-tax-'))
    .map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? undefined,
      targetHandle: e.targetHandle ?? undefined,
      edgeKind: e.data?.edgeKind,
      flowType: e.data?.flowType || 'DIVIDENDES',
      inputMode: e.data?.inputMode,
      numericAmount: e.data?.numericAmount,
      holdingPercent: e.data?.holdingPercent,
      holdingYears: e.data?.holdingYears,
      taxOption: e.data?.taxOption,
      ruleOverrides: e.data?.ruleOverrides,
      amount: e.data?.amount || undefined,
      color: e.data?.color || '#6366F1',
      lineStyle: e.data?.lineStyle || 'solid',
      curveType: e.data?.curveType || 'default',
      animated: e.data?.animated ?? true,
    }))
}

export function getMiniMapNodeColor(node: Node): string {
  const cat = (node.data as ActorNodeData | undefined)?.category
  if (cat === 'holding') return '#F59E0B'
  if (cat === 'asset') return '#10B981'
  if (cat === 'person') return '#8B5CF6'
  if (cat === 'etat') return '#EF4444'
  return '#6366F1'
}

export function buildStarterSchema(entity: CompanyEntity): {
  nodes: ArborescenceNode[]
  edges: ArborescenceEdge[]
} {
  const centerId = `entity-core-${entity.id}`
  const clientsId = `clients-${entity.id}`
  const managerId = `manager-${entity.id}`
  const chargesId = `charges-${entity.id}`

  const centerCategory: ActorCategory =
    entity.type === 'Holding'
      ? 'holding'
      : entity.type === 'SCI'
        ? 'asset'
        : entity.type === 'Compte perso'
          ? 'person'
          : 'company'

  return {
    nodes: [
      {
        id: clientsId,
        position: { x: 20, y: 120 },
        label: 'Clients & Recettes',
        category: 'client',
        badge: 'Entrée',
        subtitle: "Sources de chiffre d'affaires",
      },
      {
        id: centerId,
        entityId: entity.id,
        position: { x: 280, y: 105 },
        label: entity.name,
        category: centerCategory,
        badge: entity.type,
        amount: entity.revolutBalance,
        subtitle: `${entity.taxRegime} (${entity.taxRate}%)`,
        tag: 'Structure centrale',
      },
      {
        id: managerId,
        position: { x: 280, y: 290 },
        label: entity.manager || 'Dirigeant',
        category: 'person',
        badge: 'Gérant',
        subtitle: 'Direction & Rémunération',
      },
      {
        id: chargesId,
        position: { x: 540, y: 120 },
        label: 'Charges & Fournisseurs',
        category: 'asset',
        badge: 'Sortie',
        subtitle: 'Frais fixes, outils, prestataires',
      },
    ],
    edges: [
      {
        id: `e-in-${entity.id}`,
        source: clientsId,
        target: centerId,
        sourceHandle: 'right',
        targetHandle: 'left',
        flowType: 'Encaissements',
        color: '#10B981',
        lineStyle: 'solid',
        curveType: 'default',
        animated: true,
      },
      {
        id: `e-out-${entity.id}`,
        source: centerId,
        target: chargesId,
        sourceHandle: 'right',
        targetHandle: 'left',
        flowType: 'Dépenses',
        color: '#EF4444',
        lineStyle: 'solid',
        curveType: 'default',
        animated: false,
      },
      {
        id: `e-mgr-${entity.id}`,
        source: centerId,
        target: managerId,
        sourceHandle: 'bottom',
        targetHandle: 'top',
        flowType: 'Rémunération',
        color: '#8B5CF6',
        lineStyle: 'dotted',
        curveType: 'default',
        animated: true,
      },
    ],
  }
}
