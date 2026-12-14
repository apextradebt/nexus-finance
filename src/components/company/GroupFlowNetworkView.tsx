import React, { useState, useCallback, useEffect, useMemo } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  Handle,
  Position,
  ConnectionMode,
  MarkerType,
  useNodesState,
  useEdgesState,
  addEdge,
  type Node,
  type Edge,
  type Connection,
  type NodeProps,
  type NodeChangeset,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  User,
  Zap,
  Plus,
  Building2,
  Home,
  X,
  Trash2,
  Cloud,
  Loader2,
  Pencil,
  Landmark,
  Map as MapIcon,
  RotateCcw,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type {
  ActorCategory,
  ArborescenceEdge,
  ArborescenceNode,
  EdgeCurveType,
  EdgeStyleType,
  EntityType,
  TaxRegime,
} from '../../types/company'
import {
  MODELES_STRUCTURE,
  optionsDeCreation,
  type ModeleStructure,
} from '../../data/structureTemplates'
import { ImpactModele, ModeleGrid, ReglesModele } from './StructureModele'
import {
  ETAT_NODE_ID,
  FLOW_TYPE_META,
  formatEuros,
  inferFlowTypeFromLegacyLabel,
  type FlowInputMode,
} from '../../engine'
import { FlowLinkModal, type FlowLinkFormResult } from './flux/FlowLinkModal'

// --- Types React Flow ---

interface ActorNodeData extends Record<string, unknown> {
  label: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  tag?: string
  entityId?: string
  isDark: boolean
  isActive?: boolean
  isSimulation?: boolean
  onSelect?: () => void
  onEdit?: () => void
}

interface FlowEdgeData extends Record<string, unknown> {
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

type ActorNodeType = Node<ActorNodeData, 'actor'>
type FlowEdgeType = Edge<FlowEdgeData>

interface GroupFlowNetworkViewProps {
  theme?: 'light' | 'dark'
  onSelectNode?: (nodeId: string) => void
}

const getStrokeDasharray = (style: EdgeStyleType): string | undefined => {
  if (style === 'dashed') return '6 6'
  if (style === 'dotted') return '2 4'
  return undefined
}

const handleBaseClass =
  '!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-125 transition-transform'

// --- Carte acteur minimaliste : Nom + Badge type + 1 chiffre clé ---

const ActorNode: React.FC<NodeProps<ActorNodeType>> = ({ data, selected }) => {
  const {
    label,
    category,
    badge,
    amount,
    isDark,
    isActive,
    isSimulation,
    onSelect,
    onEdit,
  } = data

  const badgeColors: Record<ActorCategory, string> = {
    holding: 'bg-amber-100 text-amber-800 border-amber-200',
    company: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    asset: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    person: 'bg-purple-100 text-purple-800 border-purple-200',
    client: 'bg-sky-100 text-sky-800 border-sky-200',
    etat: 'bg-rose-100 text-rose-800 border-rose-200',
  }

  const ringClass =
    selected || isActive
      ? category === 'holding'
        ? 'ring-2 ring-amber-400 border-amber-300'
        : category === 'asset'
          ? 'ring-2 ring-emerald-500 border-emerald-400'
          : category === 'etat'
            ? 'ring-2 ring-rose-500 border-rose-400'
            : 'ring-2 ring-indigo-500 border-indigo-400'
      : isDark
        ? 'border-slate-700/90 hover:border-slate-600'
        : 'border-slate-200 hover:border-slate-300'

  const renderIcon = () => {
    if (category === 'holding')
      return <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
    if (category === 'asset')
      return <Home size={13} className="text-emerald-500 shrink-0" />
    if (category === 'person')
      return <User size={13} className="text-purple-500 shrink-0" />
    if (category === 'client')
      return <Zap size={13} className="text-sky-500 shrink-0" />
    if (category === 'etat')
      return <Landmark size={13} className="text-rose-500 shrink-0" />
    return <Building2 size={13} className="text-indigo-500 shrink-0" />
  }

  return (
    <div
      onClick={onSelect}
      className={`group relative min-w-[185px] max-w-[230px] px-4 py-3 rounded-2xl border backdrop-blur-md shadow-md transition-all cursor-pointer ${ringClass} ${
        isDark
          ? 'bg-slate-900/95 text-white'
          : 'bg-white/95 text-slate-800'
      }`}
    >
      <Handle
        id="top"
        type="source"
        position={Position.Top}
        className={handleBaseClass}
      />
      <Handle
        id="right"
        type="source"
        position={Position.Right}
        className={handleBaseClass}
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className={handleBaseClass}
      />
      <Handle
        id="left"
        type="source"
        position={Position.Left}
        className={handleBaseClass}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderIcon()}
          <h4 className="text-xs font-bold truncate" title={label}>
            {label}
          </h4>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!isSimulation && onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              title="Modifier ce bloc"
              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-opacity cursor-pointer"
            >
              <Pencil size={11} />
            </button>
          )}
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border shrink-0 ${badgeColors[category]}`}
          >
            {badge}
          </span>
        </div>
      </div>

      {typeof amount === 'number' && (
        <p
          className={`text-base font-extrabold mt-2 font-mono tracking-tight ${
            category === 'etat'
              ? 'text-rose-500'
              : category === 'client'
                ? 'text-emerald-500'
                : ''
          }`}
        >
          {category === 'client' ? `+${formatEuros(amount)}` : formatEuros(amount)}
        </p>
      )}
    </div>
  )
}

const nodeTypes = { actor: ActorNode }

function serializeNodes(rfNodes: ActorNodeType[]): ArborescenceNode[] {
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
    }))
}

function serializeEdges(rfEdges: FlowEdgeType[]): ArborescenceEdge[] {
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

// --- Composant interne React Flow ---

const GroupFlowNetworkInner: React.FC<GroupFlowNetworkViewProps> = ({
  theme = 'light',
  onSelectNode,
}) => {
  const {
    entities,
    activeEntity,
    setActiveEntityId,
    createEntity,
    simulationAmount,
    arborescenceNodes,
    arborescenceEdges,
    arborescenceVersion,
    isSavingArborescence,
    persistArborescence,
    resetArborescence,
    apiError,
    graphViewMode,
    scenarioParams,
    simulationResult,
    setInspectedItem,
    fiscalRules,
  } = useCompany()

  const isSimulation = graphViewMode === 'simulation'
  const isDark = theme === 'dark'
  const [showMiniMap, setShowMiniMap] = useState(false)

  const selectEntity = useCallback(
    (id?: string) => {
      if (!id) return
      if (entities.some((e) => e.id === id)) {
        setActiveEntityId(id)
      }
      onSelectNode?.(id)
    },
    [entities, setActiveEntityId, onSelectNode]
  )

  const formatEditionLabel = useCallback((config: FlowEdgeData): string => {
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
  }, [])

  const buildStyledEdge = useCallback(
    (
      id: string,
      source: string,
      target: string,
      sourceHandle: string | null | undefined,
      targetHandle: string | null | undefined,
      config: FlowEdgeData,
      labelOverride?: string,
      strokeWidth = 2.2,
      opacity = 1
    ): FlowEdgeType => ({
      id,
      source,
      target,
      sourceHandle: sourceHandle || undefined,
      targetHandle: targetHandle || undefined,
      type: config.curveType,
      animated: config.animated,
      label: labelOverride ?? formatEditionLabel(config),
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
      labelBgBorderRadius: 10,
      style: {
        stroke: config.color,
        strokeWidth,
        strokeDasharray: getStrokeDasharray(config.lineStyle),
        opacity,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: config.color,
        width: 16,
        height: 16,
      },
      data: config,
    }),
    [formatEditionLabel, isDark]
  )

  // --- État édition d'un bloc existant ---
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [editNodeLabel, setEditNodeLabel] = useState('')
  const [editNodeBadge, setEditNodeBadge] = useState('')
  const [editNodeAmount, setEditNodeAmount] = useState('')

  const openEditNodeModal = useCallback(
    (node: ArborescenceNode | ActorNodeType) => {
      const isRfNode = 'data' in node
      setEditingNodeId(node.id)
      setEditNodeLabel(isRfNode ? node.data.label : node.label)
      setEditNodeBadge(isRfNode ? node.data.badge : node.badge)
      const amt = isRfNode ? node.data.amount : node.amount
      setEditNodeAmount(typeof amt === 'number' ? String(amt) : '')
    },
    []
  )

  const hydrateNodes = useCallback(
    (savedNodes: ArborescenceNode[]): ActorNodeType[] =>
      savedNodes.map((sn) => {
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
            isDark,
            isActive: Boolean(
              linkedEntity && activeEntity?.id === linkedEntity.id
            ),
            isSimulation,
            onSelect: () => {
              if (isSimulation) {
                setInspectedItem({ kind: 'actor', id: sn.id })
              } else if (linkedEntity) {
                selectEntity(linkedEntity.id)
              } else {
                setInspectedItem({ kind: 'actor', id: sn.id })
              }
            },
            onEdit:
              sn.id === 'client-input'
                ? undefined
                : () => openEditNodeModal(sn),
          },
        }
      }),
    [
      activeEntity?.id,
      entities,
      isDark,
      isSimulation,
      openEditNodeModal,
      selectEntity,
      setInspectedItem,
      simulationAmount,
    ]
  )

  const hydrateEdges = useCallback(
    (savedEdges: ArborescenceEdge[]): FlowEdgeType[] =>
      savedEdges.map((se) =>
        buildStyledEdge(
          se.id,
          se.source,
          se.target,
          se.sourceHandle,
          se.targetHandle,
          {
            edgeKind: se.edgeKind,
            flowType: se.flowType,
            inputMode: se.inputMode,
            numericAmount: se.numericAmount,
            holdingPercent: se.holdingPercent,
            holdingYears: se.holdingYears,
            taxOption: se.taxOption,
            ruleOverrides: se.ruleOverrides,
            amount: se.amount,
            color: se.color,
            lineStyle: se.lineStyle,
            curveType: se.curveType,
            animated: se.animated,
          }
        )
      ),
    [buildStyledEdge]
  )

  const [nodes, setNodes, onNodesChange] = useNodesState<ActorNodeType>(
    hydrateNodes(arborescenceNodes)
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    hydrateEdges(arborescenceEdges)
  )

  useEffect(() => {
    setNodes(hydrateNodes(arborescenceNodes))
    setEdges(hydrateEdges(arborescenceEdges))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arborescenceVersion])

  useEffect(() => {
    setNodes((currNodes) =>
      currNodes.map((node) => {
        const linkedEntity = node.data.entityId
          ? entities.find((e) => e.id === node.data.entityId)
          : entities.find((e) => e.id === node.id)

        return {
          ...node,
          data: {
            ...node.data,
            label: linkedEntity ? linkedEntity.name : node.data.label,
            amount:
              node.id === 'client-input'
                ? simulationAmount
                : linkedEntity
                  ? linkedEntity.revolutBalance
                  : node.data.amount,
            isDark,
            isSimulation,
            isActive: Boolean(
              linkedEntity && activeEntity?.id === linkedEntity.id
            ),
            onSelect: () => {
              if (isSimulation) {
                setInspectedItem({ kind: 'actor', id: node.id })
              } else if (linkedEntity) {
                selectEntity(linkedEntity.id)
              } else {
                setInspectedItem({ kind: 'actor', id: node.id })
              }
            },
            onEdit:
              node.id === 'client-input'
                ? undefined
                : () => openEditNodeModal(node),
          },
        }
      })
    )

    setEdges((currEdges) =>
      currEdges.map((edge) =>
        edge.data
          ? buildStyledEdge(
              edge.id,
              edge.source,
              edge.target,
              edge.sourceHandle,
              edge.targetHandle,
              edge.data
            )
          : edge
      )
    )
  }, [
    activeEntity?.id,
    buildStyledEdge,
    entities,
    isDark,
    isSimulation,
    openEditNodeModal,
    selectEntity,
    setEdges,
    setInspectedItem,
    setNodes,
    simulationAmount,
  ])

  // --- États Modale d'ajout d'acteur ---
  const [isAddActorOpen, setIsAddActorOpen] = useState(false)
  const [newActorName, setNewActorName] = useState('')
  const [newActorCategory, setNewActorCategory] = useState<
    'company' | 'asset' | 'person'
  >('company')
  const [newActorBadge, setNewActorBadge] = useState('SAS')
  const [newActorAmount, setNewActorAmount] = useState('')
  const [syncAsCompanyFolder, setSyncAsCompanyFolder] = useState(true)
  const [isCreatingActor, setIsCreatingActor] = useState(false)
  const [erreurCreation, setErreurCreation] = useState<string | null>(null)

  const [acteurModeleId, setActeurModeleId] = useState('sas-operationnelle')
  const [acteurReglesExclues, setActeurReglesExclues] = useState<Set<string>>(
    new Set()
  )
  const [acteurMontant, setActeurMontant] = useState('100000')
  const [acteurTmi, setActeurTmi] = useState(0.3)
  const acteurModele = MODELES_STRUCTURE.find((m) => m.id === acteurModeleId)
  const acteurParametres = {
    montant: parseFloat(acteurMontant) || 0,
    tmi: acteurTmi,
    capital:
      parseFloat(newActorAmount) || acteurModele?.capitalParDefaut || 0,
  }
  const avecModele = newActorCategory === 'company' && syncAsCompanyFolder
  const choisirModeleActeur = (m: ModeleStructure | null) => {
    setActeurReglesExclues(new Set())
    setActeurModeleId(m ? m.id : '')
    if (m) {
      setNewActorBadge(m.type)
      setActeurMontant(String(m.montantParDefaut))
    }
  }
  const basculerRegleActeur = (titre: string) =>
    setActeurReglesExclues((prev) => {
      const suivant = new Set(prev)
      if (suivant.has(titre)) suivant.delete(titre)
      else suivant.add(titre)
      return suivant
    })

  // --- États Modale de liaison typée ---
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(
    null
  )
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null)

  const closeEdgeModal = () => {
    setPendingConnection(null)
    setEditingEdgeId(null)
  }

  const handleConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return
    setEditingEdgeId(null)
    setPendingConnection(connection)
  }, [])

  const handleEdgeClick = useCallback(
    (_: React.MouseEvent, edge: FlowEdgeType) => {
      if (isSimulation) {
        if (edge.id.startsWith('sim-tax-') && edge.data?.inspectActorId) {
          setInspectedItem({ kind: 'actor', id: edge.data.inspectActorId })
        } else if (edge.data?.edgeKind !== 'ownership') {
          setInspectedItem({ kind: 'edge', id: edge.id })
        }
        return
      }
      setPendingConnection(null)
      setEditingEdgeId(edge.id)
    },
    [isSimulation, setInspectedItem]
  )

  const handleSaveLinkModal = (result: FlowLinkFormResult) => {
    const config: FlowEdgeData = {
      edgeKind: result.edgeKind,
      flowType: result.flowType,
      inputMode: result.inputMode,
      numericAmount: result.numericAmount,
      holdingPercent: result.holdingPercent,
      holdingYears: result.holdingYears,
      taxOption: result.taxOption,
      ruleOverrides: result.ruleOverrides,
      amount: result.amount,
      color: result.color,
      lineStyle: result.lineStyle,
      curveType: result.curveType,
      animated: result.animated,
    }

    let nextEdges = edges
    if (pendingConnection && pendingConnection.source && pendingConnection.target) {
      const id = `edge-${Date.now()}`
      const newEdge = buildStyledEdge(
        id,
        pendingConnection.source,
        pendingConnection.target,
        pendingConnection.sourceHandle,
        pendingConnection.targetHandle,
        config
      )
      nextEdges = addEdge(newEdge, edges)
      setEdges(nextEdges)
    } else if (editingEdgeId) {
      nextEdges = edges.map((ed) =>
        ed.id === editingEdgeId
          ? buildStyledEdge(
              ed.id,
              ed.source,
              ed.target,
              ed.sourceHandle,
              ed.targetHandle,
              config
            )
          : ed
      )
      setEdges(nextEdges)
    }

    persistArborescence(
      serializeNodes(nodes),
      serializeEdges(nextEdges),
      undefined,
      true
    )
    closeEdgeModal()
  }

  const handleDeleteEdge = () => {
    if (!editingEdgeId) return
    const nextEdges = edges.filter((e) => e.id !== editingEdgeId)
    setEdges(nextEdges)
    persistArborescence(
      serializeNodes(nodes),
      serializeEdges(nextEdges),
      undefined,
      true
    )
    closeEdgeModal()
  }

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: ActorNodeType) => {
      if (draggedNode.id === ETAT_NODE_ID) return
      const updatedNodes = nodes.map((n) =>
        n.id === draggedNode.id ? { ...n, position: draggedNode.position } : n
      )
      setNodes(updatedNodes)
      persistArborescence(
        serializeNodes(updatedNodes),
        serializeEdges(edges),
        undefined,
        false
      )
    },
    [edges, nodes, persistArborescence, setNodes]
  )

  const handleNodesDelete = useCallback(
    (deletedNodes: ActorNodeType[]) => {
      if (isSimulation) return
      const deletedIds = new Set(deletedNodes.map((n) => n.id))
      const nextNodes = nodes.filter((n) => !deletedIds.has(n.id))
      const nextEdges = edges.filter(
        (e) => !deletedIds.has(e.source) && !deletedIds.has(e.target)
      )
      persistArborescence(
        serializeNodes(nextNodes),
        serializeEdges(nextEdges),
        undefined,
        true
      )
    },
    [edges, isSimulation, nodes, persistArborescence]
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: FlowEdgeType[]) => {
      if (isSimulation) return
      const deletedIds = new Set(deletedEdges.map((e) => e.id))
      const nextEdges = edges.filter((e) => !deletedIds.has(e.id))
      persistArborescence(
        serializeNodes(nodes),
        serializeEdges(nextEdges),
        undefined,
        true
      )
    },
    [edges, isSimulation, nodes, persistArborescence]
  )

  const fermerAjoutActeur = () => {
    setNewActorName('')
    setNewActorAmount('')
    setErreurCreation(null)
    setIsAddActorOpen(false)
  }

  const ajouterNoeudLocal = () => {
    const parsedAmount = newActorAmount ? Number(newActorAmount) : undefined
    const id = `actor-${Date.now()}`
    const newNode: ActorNodeType = {
      id,
      type: 'actor',
      position: {
        x: 240 + Math.round(Math.random() * 160),
        y: 170 + Math.round(Math.random() * 140),
      },
      data: {
        label: newActorName.trim(),
        category: newActorCategory,
        badge:
          newActorBadge.trim() ||
          (newActorCategory === 'asset'
            ? 'SCI'
            : newActorCategory === 'person'
              ? 'Dirigeant'
              : 'SAS'),
        amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
        isDark,
      },
    }
    newNode.data.onEdit = () => openEditNodeModal(newNode)
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    persistArborescence(
      serializeNodes(nextNodes),
      serializeEdges(edges),
      undefined,
      true
    )
    fermerAjoutActeur()
  }

  const handleAddActor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newActorName.trim() || isCreatingActor) return
    setErreurCreation(null)
    setIsCreatingActor(true)

    const parsedAmount = newActorAmount ? Number(newActorAmount) : undefined
    const validAmount = Number.isFinite(parsedAmount) ? parsedAmount : undefined
    const pos = {
      x: 240 + Math.round(Math.random() * 160),
      y: 170 + Math.round(Math.random() * 140),
    }

    try {
      if (newActorCategory === 'company' && syncAsCompanyFolder) {
        const badgeUpper = newActorBadge.trim().toUpperCase()
        const resolvedType: EntityType = acteurModele
          ? acteurModele.type
          : badgeUpper === 'HOLDING'
            ? 'Holding'
            : badgeUpper === 'SCI'
              ? 'SCI'
              : badgeUpper === 'SARL'
                ? 'SARL'
                : badgeUpper === 'EURL'
                  ? 'EURL'
                  : 'SAS'

        const created = await createEntity(
          newActorName.trim(),
          resolvedType,
          'Dirigeant',
          validAmount ?? 50000,
          acteurModele
            ? (acteurModele.taxRegime as TaxRegime)
            : resolvedType === 'Holding'
              ? 'IS - Régime Mère-Fille'
              : 'IS Standard',
          '',
          validAmount ?? 20000,
          acteurModele?.accroche,
          optionsDeCreation(acteurModele, acteurReglesExclues, acteurParametres)
        )

        if (created) {
          const newNode: ActorNodeType = {
            id: created.id,
            type: 'actor',
            position: pos,
            data: {
              label: created.name,
              category:
                created.type === 'Holding'
                  ? 'holding'
                  : created.type === 'SCI'
                    ? 'asset'
                    : created.type === 'Compte perso'
                      ? 'person'
                      : 'company',
              badge: newActorBadge.trim() || created.type,
              amount: created.revolutBalance,
              entityId: created.id,
              isDark,
              isActive: true,
              onSelect: () => selectEntity(created.id),
            },
          }
          const deduped = nodes.filter((n) => n.id !== created.id)
          const nextNodes = [...deduped, newNode]
          setNodes(nextNodes)
          persistArborescence(
            serializeNodes(nextNodes),
            serializeEdges(edges),
            undefined,
            true
          )
          fermerAjoutActeur()
        } else {
          setErreurCreation(
            apiError
              ? `La société n'a pas pu être créée : ${apiError}`
              : "La société n'a pas pu être créée sur Nextcloud."
          )
        }
      } else {
        ajouterNoeudLocal()
      }
    } finally {
      setIsCreatingActor(false)
    }
  }

  const handleSaveEditedNode = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingNodeId || !editNodeLabel.trim()) return
    const parsedAmount =
      editNodeAmount !== '' ? Number(editNodeAmount) : undefined
    const nextNodes = nodes.map((n) =>
      n.id === editingNodeId
        ? {
            ...n,
            data: {
              ...n.data,
              label: editNodeLabel.trim(),
              badge: editNodeBadge.trim() || n.data.badge,
              amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
            },
          }
        : n
    )
    setNodes(nextNodes)
    persistArborescence(
      serializeNodes(nextNodes),
      serializeEdges(edges),
      undefined,
      true
    )
    setEditingNodeId(null)
  }

  const handleDeleteEditedNode = () => {
    if (!editingNodeId) return
    const nextNodes = nodes.filter((n) => n.id !== editingNodeId)
    const nextEdges = edges.filter(
      (e) => e.source !== editingNodeId && e.target !== editingNodeId
    )
    setNodes(nextNodes)
    setEdges(nextEdges)
    persistArborescence(
      serializeNodes(nextNodes),
      serializeEdges(nextEdges),
      undefined,
      true
    )
    setEditingNodeId(null)
  }

  // Mesure du nœud virtuel État pour un rendu fiable des flèches
  const [etatMesure, setEtatMesure] = useState<
    { width: number; height: number } | undefined
  >()
  const handleNodesChange = useCallback(
    (changes: NodeChangeset<ActorNodeType>) => {
      const etatChanges = changes.getForNode(ETAT_NODE_ID)
      for (const c of etatChanges) {
        if (c.type === 'dimensions' && c.dimensions) {
          setEtatMesure(c.dimensions)
        }
      }
      if (etatChanges.length) changes.removeForNode(ETAT_NODE_ID)
      onNodesChange(changes)
    },
    [onNodesChange]
  )

  // --- Construction de la vue (Édition ou Simulation) ---
  const displayGraph = useMemo(() => {
    if (!isSimulation) {
      return { nodes, edges }
    }

    const simNodes: ActorNodeType[] = nodes.map((n) => {
      const account = simulationResult.accountsByActorId[n.id]
      if (n.id === 'client-input') {
        return {
          ...n,
          data: {
            ...n.data,
            amount: scenarioParams.globalRevenue ?? simulationAmount,
            isSimulation: true,
            onSelect: () => setInspectedItem({ kind: 'actor', id: n.id }),
          },
        }
      }
      return {
        ...n,
        data: {
          ...n.data,
          amount: account ? account.tresorerieNette : n.data.amount,
          isSimulation: true,
          onSelect: () => setInspectedItem({ kind: 'actor', id: n.id }),
        },
      }
    })

    const hasEtat = simulationResult.etatNode.total > 0
    const allNodes: ActorNodeType[] = [...simNodes]
    if (hasEtat) {
      const maxY = nodes.reduce((m, n) => Math.max(m, n.position.y), 0)
      const avgX = nodes.length
        ? nodes.reduce((sum, n) => sum + n.position.x, 0) / nodes.length
        : 320
      allNodes.push({
        id: ETAT_NODE_ID,
        type: 'actor',
        position: { x: avgX, y: maxY + 200 },
        draggable: false,
        selectable: true,
        measured: etatMesure,
        data: {
          label: 'État & URSSAF',
          category: 'etat',
          badge: 'Fisc',
          amount: simulationResult.etatNode.total,
          isDark,
          isSimulation: true,
          onSelect: () => setInspectedItem({ kind: 'actor', id: ETAT_NODE_ID }),
        },
      })
    }

    const fluxResultById = new Map(
      simulationResult.fluxResults.map((fr) => [fr.flowId, fr])
    )
    const maxFlowAmount = Math.max(
      1,
      ...simulationResult.fluxResults.map((fr) => fr.montantBrut)
    )

    const simEdges: FlowEdgeType[] = edges.map((edge) => {
      const data = edge.data
      if (!data) return edge

      if (data.edgeKind === 'ownership') {
        return {
          ...buildStyledEdge(
            edge.id,
            edge.source,
            edge.target,
            edge.sourceHandle,
            edge.targetHandle,
            { ...data, animated: false },
            `${data.holdingPercent ?? 0} %`,
            1.4,
            0.35
          ),
          deletable: false,
        }
      }

      const fr = fluxResultById.get(edge.id)
      const ft = inferFlowTypeFromLegacyLabel(data.flowType)
      const shortLabel = FLOW_TYPE_META[ft]?.shortLabel ?? data.flowType
      const netAmount = fr ? fr.montantNetRecu : 0
      const label = `${shortLabel} • ${formatEuros(netAmount)}`
      const strokeWidth = fr
        ? 2 + 4 * Math.sqrt(Math.max(0, fr.montantBrut) / maxFlowAmount)
        : 1.8

      return {
        ...buildStyledEdge(
          edge.id,
          edge.source,
          edge.target,
          edge.sourceHandle,
          edge.targetHandle,
          { ...data, animated: netAmount > 0 },
          label,
          strokeWidth,
          netAmount > 0 ? 1 : 0.45
        ),
        deletable: false,
      }
    })

    // Flèches synthétiques vers le nœud virtuel État (IS + cotisations + impôts)
    if (hasEtat) {
      for (const account of Object.values(simulationResult.accountsByActorId)) {
        const totalLevies =
          account.impotSocietes +
          account.cotisationsSociales +
          account.impotRevenu
        if (totalLevies <= 0) continue
        simEdges.push({
          ...buildStyledEdge(
            `sim-tax-${account.actorId}`,
            account.actorId,
            ETAT_NODE_ID,
            'bottom',
            'top',
            {
              edgeKind: 'flow',
              flowType: 'IS',
              color: '#EF4444',
              lineStyle: 'dashed',
              curveType: 'default',
              animated: true,
              inspectActorId: account.actorId,
            },
            `Impôts • ${formatEuros(totalLevies)}`,
            2.2,
            0.85
          ),
          deletable: false,
        })
      }
    }

    return { nodes: allNodes, edges: simEdges }
  }, [
    buildStyledEdge,
    edges,
    etatMesure,
    isDark,
    isSimulation,
    nodes,
    scenarioParams.globalRevenue,
    setInspectedItem,
    simulationAmount,
    simulationResult,
  ])

  // Nœuds source / cible pour FlowLinkModal
  const modalLinkContext = useMemo(() => {
    const serialized = serializeNodes(nodes)
    if (pendingConnection?.source && pendingConnection?.target) {
      const sourceNode = serialized.find((n) => n.id === pendingConnection.source)
      const targetNode = serialized.find((n) => n.id === pendingConnection.target)
      if (sourceNode && targetNode) {
        return { sourceNode, targetNode, initialEdge: null }
      }
    }
    if (editingEdgeId) {
      const ed = serializeEdges(edges).find((e) => e.id === editingEdgeId)
      if (ed) {
        const sourceNode = serialized.find((n) => n.id === ed.source)
        const targetNode = serialized.find((n) => n.id === ed.target)
        if (sourceNode && targetNode) {
          return { sourceNode, targetNode, initialEdge: ed }
        }
      }
    }
    return null
  }, [edges, editingEdgeId, nodes, pendingConnection])

  return (
    <div
      className={`relative flex-1 min-h-[460px] lg:min-h-0 h-full w-full rounded-3xl overflow-hidden border ${
        isDark
          ? 'bg-slate-950 border-slate-800'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <ReactFlow
        nodes={displayGraph.nodes}
        edges={displayGraph.edges}
        nodeTypes={nodeTypes}
        nodesConnectable={!isSimulation}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onConnect={handleConnect}
        onEdgeClick={handleEdgeClick}
        connectionMode={ConnectionMode.Loose}
        forceColorMode={isDark ? 'dark' : 'light'}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        minZoom={0.3}
        maxZoom={2}
        deleteKeyCode={isSimulation ? null : ['Backspace', 'Delete']}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.1}
          color={isDark ? '#334155' : '#CBD5E1'}
        />

        <Controls showInteractive={false} />

        {showMiniMap && (
          <MiniMap
            pannable
            zoomable
            style={{ marginBottom: 24, width: 150, height: 100 }}
            nodeColor={(node) => {
              const cat = (node.data as ActorNodeData)?.category
              if (cat === 'holding') return '#F59E0B'
              if (cat === 'asset') return '#10B981'
              if (cat === 'person') return '#8B5CF6'
              if (cat === 'etat') return '#EF4444'
              return '#6366F1'
            }}
          />
        )}

        {/* Barre flottante minimaliste */}
        <Panel position="top-right" className="flex items-center gap-1.5">
          <div
            className={`p-2 rounded-xl border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/85 border-slate-700 text-slate-300'
                : 'bg-white/90 border-slate-200 text-slate-600'
            }`}
            title={
              isSavingArborescence
                ? 'Sauvegarde Nextcloud en cours...'
                : 'Synchronisé avec Nextcloud'
            }
          >
            {isSavingArborescence ? (
              <Loader2 size={14} className="animate-spin text-indigo-500" />
            ) : (
              <Cloud size={14} className="text-emerald-500" />
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMiniMap((v) => !v)}
            title={showMiniMap ? 'Masquer la carte' : 'Afficher la carte'}
            className={`p-2 rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
              showMiniMap
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : isDark
                  ? 'bg-slate-900/85 border-slate-700 text-slate-300 hover:text-white'
                  : 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapIcon size={14} />
          </button>

          {!isSimulation && (
            <>
              <button
                type="button"
                onClick={resetArborescence}
                title="Réinitialiser l'arborescence"
                className={`p-2 rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-slate-900/85 border-slate-700 text-slate-300 hover:text-white'
                    : 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <RotateCcw size={14} />
              </button>

              <button
                id="arborescence-add-actor-btn"
                type="button"
                onClick={() => {
                  setErreurCreation(null)
                  setIsAddActorOpen(true)
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
              >
                <Plus size={14} />
                Acteur
              </button>
            </>
          )}
        </Panel>

        {isSimulation && (
          <Panel position="top-left">
            <div
              className={`px-3 py-1.5 rounded-xl text-[11px] font-medium border backdrop-blur-md ${
                isDark
                  ? 'bg-slate-900/80 border-slate-700 text-slate-300'
                  : 'bg-white/85 border-slate-200 text-slate-600'
              }`}
            >
              Cliquez sur une flèche ou un acteur pour inspecter le calcul
            </div>
          </Panel>
        )}
      </ReactFlow>

      {/* --- Modale : Lien typé (Flux monétaire ou Détention) --- */}
      {modalLinkContext && (
        <FlowLinkModal
          isDark={isDark}
          sourceNode={modalLinkContext.sourceNode}
          targetNode={modalLinkContext.targetNode}
          initialEdge={modalLinkContext.initialEdge}
          arborescenceNodes={serializeNodes(nodes)}
          arborescenceEdges={serializeEdges(edges)}
          entities={entities}
          fiscalRules={fiscalRules}
          scenarioParams={scenarioParams}
          onSave={handleSaveLinkModal}
          onDelete={editingEdgeId ? handleDeleteEdge : undefined}
          onClose={closeEdgeModal}
        />
      )}

      {/* --- Modale : Ajouter un acteur --- */}
      {isAddActorOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => void handleAddActor(e)}
            className={`w-full ${avecModele ? 'max-w-2xl' : 'max-w-md'} max-h-full overflow-y-auto custom-scrollbar rounded-3xl p-6 shadow-2xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Nouvel acteur</h3>
              <button
                type="button"
                onClick={() => setIsAddActorOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                {
                  id: 'company',
                  label: 'Entreprise',
                  defaultBadge: 'SAS',
                  icon: Building2,
                },
                {
                  id: 'asset',
                  label: 'Bien / SCI',
                  defaultBadge: 'SCI',
                  icon: Home,
                },
                {
                  id: 'person',
                  label: 'Personne',
                  defaultBadge: 'Dirigeant',
                  icon: User,
                },
              ].map(({ id, label, defaultBadge, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setNewActorCategory(id as 'company' | 'asset' | 'person')
                    setNewActorBadge(defaultBadge)
                  }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                    newActorCategory === id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nom</label>
                <input
                  type="text"
                  required
                  value={newActorName}
                  onChange={(e) => setNewActorName(e.target.value)}
                  placeholder={
                    newActorCategory === 'asset'
                      ? 'Ex : SCI Patrimoine'
                      : newActorCategory === 'person'
                        ? 'Ex : Associé fondateur'
                        : 'Ex : SAS Conseil'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Type / Badge
                  </label>
                  <input
                    type="text"
                    value={newActorBadge}
                    onChange={(e) => setNewActorBadge(e.target.value)}
                    placeholder="SAS, Holding, SCI..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Solde initial (€)
                  </label>
                  <input
                    type="number"
                    value={newActorAmount}
                    onChange={(e) => setNewActorAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {newActorCategory === 'company' && (
                <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncAsCompanyFolder}
                    onChange={(e) => setSyncAsCompanyFolder(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  <span>
                    Créer aussi la société et son dossier sur Nextcloud
                  </span>
                </label>
              )}

              {avecModele && (
                <div className="space-y-4 pt-2">
                  <ModeleGrid
                    modeleId={acteurModeleId}
                    onChoisir={choisirModeleActeur}
                    isDark={isDark}
                    compact
                  />
                  {acteurModele && (
                    <ReglesModele
                      modele={acteurModele}
                      exclues={acteurReglesExclues}
                      onBasculer={basculerRegleActeur}
                      isDark={isDark}
                    />
                  )}
                  {acteurModele && (
                    <ImpactModele
                      modele={acteurModele}
                      parametres={acteurParametres}
                      montant={acteurMontant}
                      onMontant={setActeurMontant}
                      onTmi={setActeurTmi}
                      isDark={isDark}
                    />
                  )}
                </div>
              )}
            </div>

            {erreurCreation && (
              <div className="mt-4 p-3 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs space-y-2">
                <p className="font-semibold">{erreurCreation}</p>
                <button
                  type="button"
                  onClick={ajouterNoeudLocal}
                  className="px-3 py-1.5 rounded-xl bg-white border border-red-200 font-semibold hover:bg-red-100 cursor-pointer"
                >
                  Ajouter seulement au graphe
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setIsAddActorOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isCreatingActor}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white cursor-pointer"
              >
                {isCreatingActor ? 'Création...' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- Modale : Modifier / Supprimer un bloc existant --- */}
      {editingNodeId && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveEditedNode}
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Modifier le bloc</h3>
              <button
                type="button"
                onClick={() => setEditingNodeId(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nom</label>
                <input
                  type="text"
                  required
                  value={editNodeLabel}
                  onChange={(e) => setEditNodeLabel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Badge
                  </label>
                  <input
                    type="text"
                    value={editNodeBadge}
                    onChange={(e) => setEditNodeBadge(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Solde (€)
                  </label>
                  <input
                    type="number"
                    value={editNodeAmount}
                    onChange={(e) => setEditNodeAmount(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6">
              <button
                type="button"
                onClick={handleDeleteEditedNode}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
              >
                <Trash2 size={14} />
                Supprimer
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNodeId(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export const GroupFlowNetworkView: React.FC<GroupFlowNetworkViewProps> = (
  props
) => (
  <ReactFlowProvider>
    <GroupFlowNetworkInner {...props} />
  </ReactFlowProvider>
)
