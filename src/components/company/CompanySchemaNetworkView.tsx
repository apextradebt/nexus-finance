import React, { useState, useCallback, useEffect, useRef } from 'react'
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
  Check,
  Sparkles,
  Cloud,
  CloudOff,
  Loader2,
  RotateCcw,
  Pencil,
  Maximize2,
  Minimize2,
  Network,
  Landmark,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import { companyApi } from '../../services/companyApi'
import { companyLocalStore } from '../../services/companyLocalStore'
import type {
  ActorCategory,
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
  EdgeCurveType,
  EdgeStyleType,
} from '../../types/company'

// --- Types React Flow ---

interface SchemaNodeData extends Record<string, unknown> {
  label: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  tag?: string
  entityId?: string
  isDark: boolean
  onEdit?: () => void
}

interface SchemaEdgeData extends Record<string, unknown> {
  flowType: string
  amount?: string
  color: string
  lineStyle: EdgeStyleType
  curveType: EdgeCurveType
  animated: boolean
}

type SchemaNodeType = Node<SchemaNodeData, 'schemaNode'>
type SchemaEdgeType = Edge<SchemaEdgeData>

interface CompanySchemaNetworkViewProps {
  theme?: 'light' | 'dark'
}

// --- Presets de flux et couleurs ---

const FLOW_PRESETS = [
  {
    id: 'gain',
    label: 'Encaissements',
    color: '#10B981',
    style: 'solid' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'rentree',
    label: 'Flux interne',
    color: '#3B82F6',
    style: 'dashed' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'depense',
    label: 'Dépenses',
    color: '#EF4444',
    style: 'solid' as EdgeStyleType,
    animated: false,
  },
  {
    id: 'remuneration',
    label: 'Rémunération',
    color: '#8B5CF6',
    style: 'dotted' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'reinvest',
    label: 'Investissement',
    color: '#F59E0B',
    style: 'dashed' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'prestation',
    label: 'Prestation / Service',
    color: '#6366F1',
    style: 'solid' as EdgeStyleType,
    animated: true,
  },
]

const COLOR_SWATCHES = [
  '#10B981',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#64748B',
]

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(val)

const getStrokeDasharray = (style: EdgeStyleType): string | undefined => {
  if (style === 'dashed') return '6 6'
  if (style === 'dotted') return '2 4'
  return undefined
}

function buildStarterSchema(entity: CompanyEntity): {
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

// --- Custom Node avec 4 points d'ancrage ---

const handleBaseClass =
  '!w-3 !h-3 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-125 transition-transform'

const SchemaActorNode: React.FC<NodeProps<SchemaNodeType>> = ({
  data,
  selected,
}) => {
  const { label, category, badge, amount, subtitle, tag, isDark, onEdit } = data

  const badgeColors: Record<ActorCategory, string> = {
    holding: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    company: 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]',
    asset: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]',
    person: 'bg-purple-100 text-purple-800 border-purple-200',
    client: 'bg-amber-100 text-amber-800 border-amber-200',
    etat: 'bg-rose-100 text-rose-800 border-rose-200',
  }

  const ringClass = selected
    ? category === 'holding'
      ? 'ring-2 ring-amber-400 border-amber-300'
      : category === 'asset'
        ? 'ring-2 ring-emerald-500 border-emerald-400'
        : 'ring-2 ring-indigo-500 border-indigo-400'
    : isDark
      ? 'border-slate-700'
      : 'border-slate-200'

  const renderIcon = () => {
    if (category === 'holding')
      return (
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
      )
    if (category === 'asset')
      return <Home size={14} className="text-emerald-500" />
    if (category === 'person')
      return <User size={14} className="text-purple-500" />
    if (category === 'client')
      return <Zap size={14} className="text-amber-500" />
    if (category === 'etat')
      return <Landmark size={14} className="text-rose-500" />
    return <Building2 size={14} className="text-indigo-500" />
  }

  return (
    <div
      className={`group relative min-w-[195px] max-w-[245px] p-3.5 rounded-3xl border backdrop-blur-xl shadow-lg transition-all cursor-grab active:cursor-grabbing ${ringClass} ${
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

      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderIcon()}
          <h4 className="text-xs font-bold truncate">{label}</h4>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              title="Modifier ou supprimer ce bloc"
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
        <p className="text-base font-extrabold my-1 font-mono">
          {category === 'client'
            ? `+${formatCurrency(amount)}`
            : formatCurrency(amount)}
        </p>
      )}

      {(subtitle || tag) && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
          <span className="truncate">{subtitle}</span>
          {tag && (
            <span className="text-indigo-500 dark:text-indigo-400 font-semibold shrink-0">
              {tag}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

const nodeTypes = { schemaNode: SchemaActorNode }

function serializeNodes(rfNodes: SchemaNodeType[]): ArborescenceNode[] {
  return rfNodes.map((n) => ({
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

function serializeEdges(rfEdges: SchemaEdgeType[]): ArborescenceEdge[] {
  return rfEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? undefined,
    targetHandle: e.targetHandle ?? undefined,
    flowType: e.data?.flowType || 'Flux',
    amount: e.data?.amount || undefined,
    color: e.data?.color || '#6366F1',
    lineStyle: e.data?.lineStyle || 'solid',
    curveType: e.data?.curveType || 'default',
    animated: e.data?.animated ?? true,
  }))
}

const CompanySchemaNetworkInner: React.FC<CompanySchemaNetworkViewProps> = ({
  theme = 'light',
}) => {
  const { activeEntity } = useCompany()
  const isDark = theme === 'dark'

  const [isLoading, setIsLoading] = useState(true)
  const [syncStatus, setSyncStatus] = useState<
    'saved' | 'saving' | 'local'
  >('saved')
  const [isExpanded, setIsExpanded] = useState(false)

  // Modale ajout de bloc
  const [isAddBlockOpen, setIsAddBlockOpen] = useState(false)
  const [newBlockName, setNewBlockName] = useState('')
  const [newBlockCategory, setNewBlockCategory] =
    useState<ActorCategory>('company')
  const [newBlockBadge, setNewBlockBadge] = useState('Pôle')
  const [newBlockAmount, setNewBlockAmount] = useState('')
  const [newBlockSubtitle, setNewBlockSubtitle] = useState('')

  // Modale édition d'un bloc
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [editNodeLabel, setEditNodeLabel] = useState('')
  const [editNodeBadge, setEditNodeBadge] = useState('')
  const [editNodeAmount, setEditNodeAmount] = useState('')
  const [editNodeSubtitle, setEditNodeSubtitle] = useState('')

  // Modale liaison (création ou édition)
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(
    null
  )
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null)
  const [edgeFlowType, setEdgeFlowType] = useState(FLOW_PRESETS[0].label)
  const [edgeAmount, setEdgeAmount] = useState('')
  const [edgeColor, setEdgeColor] = useState(FLOW_PRESETS[0].color)
  const [edgeLineStyle, setEdgeLineStyle] = useState<EdgeStyleType>('solid')
  const [edgeCurveType, setEdgeCurveType] = useState<EdgeCurveType>('default')
  const [edgeAnimated, setEdgeAnimated] = useState(true)

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeEntityIdRef = useRef(activeEntity?.id ?? '')
  activeEntityIdRef.current = activeEntity?.id ?? ''

  const openEditNodeModal = useCallback(
    (node: ArborescenceNode | SchemaNodeType) => {
      const isRfNode = 'data' in node
      setEditingNodeId(node.id)
      setEditNodeLabel(isRfNode ? node.data.label : node.label)
      setEditNodeBadge(isRfNode ? node.data.badge : node.badge)
      const amt = isRfNode ? node.data.amount : node.amount
      setEditNodeAmount(typeof amt === 'number' ? String(amt) : '')
      setEditNodeSubtitle(
        (isRfNode ? node.data.subtitle : node.subtitle) || ''
      )
    },
    []
  )

  const buildStyledEdge = useCallback(
    (
      id: string,
      source: string,
      target: string,
      sourceHandle: string | null | undefined,
      targetHandle: string | null | undefined,
      config: SchemaEdgeData
    ): SchemaEdgeType => ({
      id,
      source,
      target,
      sourceHandle: sourceHandle || undefined,
      targetHandle: targetHandle || undefined,
      type: config.curveType,
      animated: config.animated,
      label: config.amount
        ? `${config.flowType} • ${config.amount}`
        : config.flowType,
      labelStyle: {
        fill: isDark ? '#F8FAFC' : '#1E293B',
        fontWeight: 600,
        fontSize: 11,
      },
      labelBgStyle: {
        fill: isDark ? '#0F172A' : '#FFFFFF',
        fillOpacity: 0.9,
        stroke: config.color,
        strokeWidth: 1,
      },
      labelBgPadding: [8, 4],
      labelBgBorderRadius: 12,
      style: {
        stroke: config.color,
        strokeWidth: 2.5,
        strokeDasharray: getStrokeDasharray(config.lineStyle),
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: config.color,
        width: 18,
        height: 18,
      },
      data: config,
    }),
    [isDark]
  )

  const hydrateNodes = useCallback(
    (savedNodes: ArborescenceNode[]): SchemaNodeType[] =>
      savedNodes.map((sn) => ({
        id: sn.id,
        type: 'schemaNode',
        position: sn.position,
        data: {
          label: sn.label,
          category: sn.category,
          badge: sn.badge,
          amount: sn.amount,
          subtitle: sn.subtitle,
          tag: sn.tag,
          entityId: sn.entityId,
          isDark,
          onEdit: () => openEditNodeModal(sn),
        },
      })),
    [isDark, openEditNodeModal]
  )

  const hydrateEdges = useCallback(
    (savedEdges: ArborescenceEdge[]): SchemaEdgeType[] =>
      savedEdges.map((se) =>
        buildStyledEdge(
          se.id,
          se.source,
          se.target,
          se.sourceHandle,
          se.targetHandle,
          {
            flowType: se.flowType,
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

  const [nodes, setNodes, onNodesChange] = useNodesState<SchemaNodeType>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<SchemaEdgeType>([])

  // Charger le schéma unique à l'entreprise sélectionnée à chaque changement d'entreprise
  useEffect(() => {
    if (!activeEntity) return
    let cancelled = false
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }

    const entityId = activeEntity.id
    setIsLoading(true)
    setEditingNodeId(null)
    setEditingEdgeId(null)
    setPendingConnection(null)

    const loadSchema = async () => {
      try {
        const remote = await companyApi.fetchCompanySchema(entityId)
        if (cancelled) return
        companyLocalStore.saveCompanySchema(entityId, remote)
        setNodes(hydrateNodes(remote.nodes))
        setEdges(hydrateEdges(remote.edges))
        setSyncStatus('saved')
      } catch {
        if (cancelled) return
        const cached = companyLocalStore.getCompanySchema(entityId)
        const fallback = cached ?? buildStarterSchema(activeEntity)
        setNodes(hydrateNodes(fallback.nodes))
        setEdges(hydrateEdges(fallback.edges))
        setSyncStatus('local')
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void loadSchema()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntity?.id])

  // Mettre à jour le thème sans perdre les positions
  useEffect(() => {
    setNodes((curr) =>
      curr.map((n) => ({
        ...n,
        data: {
          ...n.data,
          isDark,
          onEdit: () => openEditNodeModal(n),
        },
      }))
    )
    setEdges((curr) =>
      curr.map((e) =>
        e.data
          ? buildStyledEdge(
              e.id,
              e.source,
              e.target,
              e.sourceHandle,
              e.targetHandle,
              e.data
            )
          : e
      )
    )
  }, [buildStyledEdge, isDark, openEditNodeModal, setEdges, setNodes])

  const persistSchema = useCallback(
    (
      nextNodes: SchemaNodeType[],
      nextEdges: SchemaEdgeType[],
      immediate = false
    ) => {
      const entityId = activeEntityIdRef.current
      const payload = {
        nodes: serializeNodes(nextNodes),
        edges: serializeEdges(nextEdges),
      }
      companyLocalStore.saveCompanySchema(entityId, {
        ...payload,
        updatedAt: new Date().toISOString(),
      })

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }

      const flush = async () => {
        setSyncStatus('saving')
        try {
          await companyApi.saveCompanySchema(entityId, payload)
          if (activeEntityIdRef.current === entityId) {
            setSyncStatus('saved')
          }
        } catch {
          if (activeEntityIdRef.current === entityId) {
            setSyncStatus('local')
          }
        }
      }

      if (immediate) {
        void flush()
      } else {
        setSyncStatus('saving')
        saveTimerRef.current = setTimeout(() => {
          void flush()
        }, 600)
      }
    },
    []
  )

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: SchemaNodeType) => {
      const updated = nodes.map((n) =>
        n.id === draggedNode.id ? { ...n, position: draggedNode.position } : n
      )
      setNodes(updated)
      persistSchema(updated, edges, false)
    },
    [edges, nodes, persistSchema, setNodes]
  )

  const handleNodesDelete = useCallback(
    (deletedNodes: SchemaNodeType[]) => {
      const deletedIds = new Set(deletedNodes.map((n) => n.id))
      const nextNodes = nodes.filter((n) => !deletedIds.has(n.id))
      const nextEdges = edges.filter(
        (e) => !deletedIds.has(e.source) && !deletedIds.has(e.target)
      )
      persistSchema(nextNodes, nextEdges, true)
    },
    [edges, nodes, persistSchema]
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: SchemaEdgeType[]) => {
      const deletedIds = new Set(deletedEdges.map((e) => e.id))
      const nextEdges = edges.filter((e) => !deletedIds.has(e.id))
      persistSchema(nodes, nextEdges, true)
    },
    [edges, nodes, persistSchema]
  )

  const isEdgeModalOpen = pendingConnection !== null || editingEdgeId !== null

  const openEdgeModalForConnection = useCallback((connection: Connection) => {
    setEditingEdgeId(null)
    setPendingConnection(connection)
    setEdgeFlowType(FLOW_PRESETS[0].label)
    setEdgeAmount('')
    setEdgeColor(FLOW_PRESETS[0].color)
    setEdgeLineStyle(FLOW_PRESETS[0].style)
    setEdgeCurveType('default')
    setEdgeAnimated(FLOW_PRESETS[0].animated)
  }, [])

  const openEdgeModalForEdit = useCallback(
    (_: React.MouseEvent, edge: SchemaEdgeType) => {
      setPendingConnection(null)
      setEditingEdgeId(edge.id)
      setEdgeFlowType(edge.data?.flowType || 'Flux')
      setEdgeAmount(edge.data?.amount || '')
      setEdgeColor(edge.data?.color || '#6366F1')
      setEdgeLineStyle(edge.data?.lineStyle || 'solid')
      setEdgeCurveType(edge.data?.curveType || 'default')
      setEdgeAnimated(edge.data?.animated ?? true)
    },
    []
  )

  const closeEdgeModal = () => {
    setPendingConnection(null)
    setEditingEdgeId(null)
  }

  const handleSaveEdge = (e: React.FormEvent) => {
    e.preventDefault()
    const config: SchemaEdgeData = {
      flowType: edgeFlowType.trim() || 'Flux',
      amount: edgeAmount.trim() || undefined,
      color: edgeColor,
      lineStyle: edgeLineStyle,
      curveType: edgeCurveType,
      animated: edgeAnimated,
    }

    let nextEdges = edges
    if (pendingConnection) {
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

    persistSchema(nodes, nextEdges, true)
    closeEdgeModal()
  }

  const handleDeleteEdge = () => {
    if (!editingEdgeId) return
    const nextEdges = edges.filter((e) => e.id !== editingEdgeId)
    setEdges(nextEdges)
    persistSchema(nodes, nextEdges, true)
    closeEdgeModal()
  }

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBlockName.trim()) return

    const id = `block-${Date.now()}`
    const parsedAmount = newBlockAmount ? Number(newBlockAmount) : undefined
    const newNode: SchemaNodeType = {
      id,
      type: 'schemaNode',
      position: {
        x: 160 + Math.round(Math.random() * 180),
        y: 120 + Math.round(Math.random() * 140),
      },
      data: {
        label: newBlockName.trim(),
        category: newBlockCategory,
        badge: newBlockBadge.trim() || 'Bloc',
        amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
        subtitle: newBlockSubtitle.trim() || undefined,
        isDark,
      },
    }
    newNode.data.onEdit = () => openEditNodeModal(newNode)

    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    persistSchema(nextNodes, edges, true)

    setNewBlockName('')
    setNewBlockAmount('')
    setNewBlockSubtitle('')
    setIsAddBlockOpen(false)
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
              subtitle: editNodeSubtitle.trim() || undefined,
            },
          }
        : n
    )
    setNodes(nextNodes)
    persistSchema(nextNodes, edges, true)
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
    persistSchema(nextNodes, nextEdges, true)
    setEditingNodeId(null)
  }

  const handleResetSchema = () => {
    if (!activeEntity) return
    const starter = buildStarterSchema(activeEntity)
    const nextNodes = hydrateNodes(starter.nodes)
    const nextEdges = hydrateEdges(starter.edges)
    setNodes(nextNodes)
    setEdges(nextEdges)
    persistSchema(nextNodes, nextEdges, true)
  }

  if (!activeEntity) return null

  const containerClass = isExpanded
    ? 'fixed inset-4 z-50 flex flex-col rounded-3xl overflow-hidden border shadow-2xl'
    : 'relative flex flex-col rounded-3xl overflow-hidden border min-h-[540px] h-full'

  return (
    <div
      className={`${containerClass} transition-all duration-300 backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
            <Network size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold truncate">
              Schéma interactif — {activeEntity.name}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Diagramme propre à cette société • glissez les points bleus pour relier
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
            title="Sauvegardé automatiquement dans le dossier Nextcloud de cette société (.schema.json)"
          >
            {syncStatus === 'saving' ? (
              <>
                <Loader2 size={11} className="animate-spin text-indigo-500" />
                Sauvegarde...
              </>
            ) : syncStatus === 'saved' ? (
              <>
                <Cloud size={11} className="text-emerald-500" />
                Nextcloud
              </>
            ) : (
              <>
                <CloudOff size={11} className="text-amber-500" />
                Local
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handleResetSchema}
            title="Réinitialiser le schéma de cette entreprise"
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RotateCcw size={13} />
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            title={isExpanded ? 'Réduire' : 'Agrandir le schéma'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {isExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>

          <button
            id="company-schema-add-block-btn"
            type="button"
            onClick={() => setIsAddBlockOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Plus size={13} />
            <span>Ajouter un bloc</span>
          </button>
        </div>
      </div>

      {/* Canvas React Flow */}
      <div
        className={`relative flex-1 min-h-[460px] w-full ${
          isDark ? 'bg-slate-950' : 'bg-slate-50/80'
        }`}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 size={22} className="animate-spin text-indigo-500" />
            <span>Chargement du schéma de {activeEntity.name}...</span>
          </div>
        ) : (
          <ReactFlow
            key={activeEntity.id}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={handleNodeDragStop}
            onNodesDelete={handleNodesDelete}
            onEdgesDelete={handleEdgesDelete}
            onConnect={openEdgeModalForConnection}
            onEdgeClick={openEdgeModalForEdit}
            connectionMode={ConnectionMode.Loose}
            forceColorMode={isDark ? 'dark' : 'light'}
            fitView
            fitViewOptions={{ padding: 0.22 }}
            minZoom={0.35}
            maxZoom={2}
            deleteKeyCode={['Backspace', 'Delete']}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.1}
              color={isDark ? '#334155' : '#CBD5E1'}
            />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              nodeColor={(node) => {
                const cat = (node.data as SchemaNodeData)?.category
                if (cat === 'holding') return '#F59E0B'
                if (cat === 'asset') return '#10B981'
                if (cat === 'person') return '#8B5CF6'
                if (cat === 'client') return '#F59E0B'
                return '#6366F1'
              }}
            />
            <Panel position="bottom-left">
              <div
                className={`px-2.5 py-1 rounded-xl text-[10px] font-medium border backdrop-blur-md ${
                  isDark
                    ? 'bg-slate-900/80 border-slate-700 text-slate-400'
                    : 'bg-white/85 border-slate-200 text-slate-500'
                }`}
              >
                Cliquez sur un lien pour le modifier • Suppr pour effacer
              </div>
            </Panel>
          </ReactFlow>
        )}
      </div>

      {/* --- Modale : Ajouter un bloc --- */}
      {isAddBlockOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleAddBlock}
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">
                Nouveau bloc ({activeEntity.name})
              </h3>
              <button
                type="button"
                onClick={() => setIsAddBlockOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {[
                {
                  id: 'company' as ActorCategory,
                  label: 'Pôle',
                  defaultBadge: 'Pôle',
                  icon: Building2,
                },
                {
                  id: 'client' as ActorCategory,
                  label: 'Client',
                  defaultBadge: 'Entrée',
                  icon: Zap,
                },
                {
                  id: 'asset' as ActorCategory,
                  label: 'Actif / Compte',
                  defaultBadge: 'Compte',
                  icon: Home,
                },
                {
                  id: 'person' as ActorCategory,
                  label: 'Personne',
                  defaultBadge: 'Rôle',
                  icon: User,
                },
              ].map(({ id, label, defaultBadge, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setNewBlockCategory(id)
                    setNewBlockBadge(defaultBadge)
                  }}
                  className={`flex flex-col items-center gap-1 p-2.5 rounded-2xl border text-[11px] font-semibold transition-all cursor-pointer ${
                    newBlockCategory === id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Icon size={16} />
                  <span className="truncate max-w-full">{label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nom</label>
                <input
                  type="text"
                  required
                  value={newBlockName}
                  onChange={(e) => setNewBlockName(e.target.value)}
                  placeholder="Ex : Compte Urssaf, Pôle R&D, Clients B2B..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Badge
                  </label>
                  <input
                    type="text"
                    value={newBlockBadge}
                    onChange={(e) => setNewBlockBadge(e.target.value)}
                    placeholder="Pôle, Compte, Entrée..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Montant (€)
                  </label>
                  <input
                    type="number"
                    value={newBlockAmount}
                    onChange={(e) => setNewBlockAmount(e.target.value)}
                    placeholder="Optionnel"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description courte (optionnel)
                </label>
                <input
                  type="text"
                  value={newBlockSubtitle}
                  onChange={(e) => setNewBlockSubtitle(e.target.value)}
                  placeholder="Ex : Budget mensuel, Prestataire cloud..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setIsAddBlockOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                Ajouter au schéma
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- Modale : Modifier / Supprimer un bloc --- */}
      {editingNodeId && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveEditedNode}
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${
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
                    Montant (€)
                  </label>
                  <input
                    type="number"
                    value={editNodeAmount}
                    onChange={(e) => setEditNodeAmount(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description courte
                </label>
                <input
                  type="text"
                  value={editNodeSubtitle}
                  onChange={(e) => setEditNodeSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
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

      {/* --- Modale : Configurer / Modifier une liaison --- */}
      {isEdgeModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveEdge}
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">
                {editingEdgeId ? 'Modifier la liaison' : 'Type de liaison'}
              </h3>
              <button
                type="button"
                onClick={closeEdgeModal}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold mb-2">
                Type de flux
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FLOW_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setEdgeFlowType(preset.label)
                      setEdgeColor(preset.color)
                      setEdgeLineStyle(preset.style)
                      setEdgeAnimated(preset.animated)
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                      edgeFlowType === preset.label
                        ? 'text-white border-transparent shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                    style={
                      edgeFlowType === preset.label
                        ? { backgroundColor: preset.color }
                        : undefined
                    }
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Libellé
                </label>
                <input
                  type="text"
                  required
                  value={edgeFlowType}
                  onChange={(e) => setEdgeFlowType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Montant (optionnel)
                </label>
                <input
                  type="text"
                  value={edgeAmount}
                  onChange={(e) => setEdgeAmount(e.target.value)}
                  placeholder="Ex : 2 500 €/mois"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold mb-2">
                Couleur du trait
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setEdgeColor(swatch)}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                    style={{ backgroundColor: swatch }}
                  >
                    {edgeColor === swatch && (
                      <Check size={14} className="text-white" />
                    )}
                  </button>
                ))}
                <input
                  type="color"
                  value={edgeColor}
                  onChange={(e) => setEdgeColor(e.target.value)}
                  title="Couleur personnalisée"
                  className="w-7 h-7 rounded-full cursor-pointer border-0 bg-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Style du trait
                </label>
                <select
                  value={edgeLineStyle}
                  onChange={(e) =>
                    setEdgeLineStyle(e.target.value as EdgeStyleType)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                >
                  <option value="solid" className="text-slate-900">
                    Continu
                  </option>
                  <option value="dashed" className="text-slate-900">
                    Tirets
                  </option>
                  <option value="dotted" className="text-slate-900">
                    Pointillés
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Forme du lien
                </label>
                <select
                  value={edgeCurveType}
                  onChange={(e) =>
                    setEdgeCurveType(e.target.value as EdgeCurveType)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                >
                  <option value="default" className="text-slate-900">
                    Courbe (Bézier)
                  </option>
                  <option value="smoothstep" className="text-slate-900">
                    Angle droit
                  </option>
                  <option value="straight" className="text-slate-900">
                    Ligne droite
                  </option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer mb-6">
              <input
                type="checkbox"
                checked={edgeAnimated}
                onChange={(e) => setEdgeAnimated(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <Sparkles size={14} className="text-indigo-500" />
              Animer le sens du flux
            </label>

            <div className="flex items-center justify-between">
              {editingEdgeId ? (
                <button
                  type="button"
                  onClick={handleDeleteEdge}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                >
                  <Trash2 size={14} />
                  Supprimer
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeEdgeModal}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                >
                  Valider
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export const CompanySchemaNetworkView: React.FC<
  CompanySchemaNetworkViewProps
> = (props) => (
  <ReactFlowProvider>
    <CompanySchemaNetworkInner {...props} />
  </ReactFlowProvider>
)
