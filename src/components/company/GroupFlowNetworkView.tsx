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
  Check,
  Sparkles,
  Cloud,
  Loader2,
  Pencil,
  Landmark,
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
import { MODELES_STRUCTURE, optionsDeCreation, type ModeleStructure } from '../../data/structureTemplates'
import { ImpactModele, ModeleGrid, ReglesModele } from './StructureModele'
import { ETAT_NODE_ID, type TypeFlux } from '../../fiscal/types'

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
  onSelect?: () => void
  onEdit?: () => void
}

interface FlowEdgeData extends Record<string, unknown> {
  flowType: string
  amount?: string
  color: string
  lineStyle: EdgeStyleType
  curveType: EdgeCurveType
  animated: boolean
}

type ActorNodeType = Node<ActorNodeData, 'actor'>
type FlowEdgeType = Edge<FlowEdgeData>

interface GroupFlowNetworkViewProps {
  theme?: 'light' | 'dark'
  onSelectNode?: (nodeId: string) => void
}

// --- Presets de flux et couleurs ---

const FLOW_PRESETS = [
  {
    id: 'gain',
    label: 'Gain / Revenu',
    color: '#10B981',
    style: 'solid' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'rentree',
    label: 'Rentrée trésorerie',
    color: '#3B82F6',
    style: 'dashed' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'depense',
    label: 'Dépense / Charge',
    color: '#EF4444',
    style: 'solid' as EdgeStyleType,
    animated: false,
  },
  {
    id: 'dividende',
    label: 'Remontée dividendes',
    color: '#6366F1',
    style: 'dashed' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'reinvest',
    label: 'Réinvestissement',
    color: '#F59E0B',
    style: 'dotted' as EdgeStyleType,
    animated: true,
  },
  {
    id: 'loyer',
    label: 'Loyer / Redevance',
    color: '#8B5CF6',
    style: 'solid' as EdgeStyleType,
    animated: false,
  },
]

const COLOR_SWATCHES = [
  '#10B981', // Émeraude
  '#3B82F6', // Bleu
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#F59E0B', // Ambre
  '#EF4444', // Rouge
  '#EC4899', // Rose
  '#64748B', // Ardoise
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

// --- Custom Node avec 4 points d'ancrage (1 sur chaque côté) ---

const handleBaseClass =
  '!w-3 !h-3 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 hover:!scale-125 transition-transform'

const ActorNode: React.FC<NodeProps<ActorNodeType>> = ({ data, selected }) => {
  const {
    label,
    category,
    badge,
    amount,
    subtitle,
    tag,
    isDark,
    isActive,
    onSelect,
    onEdit,
  } = data

  const badgeColors: Record<ActorCategory, string> = {
    holding: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    company: 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]',
    asset: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]',
    person: 'bg-purple-100 text-purple-800 border-purple-200',
    client: 'bg-amber-100 text-amber-800 border-amber-200',
    etat: 'bg-rose-100 text-rose-800 border-rose-200',
  }

  const ringClass =
    selected || isActive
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
      onClick={onSelect}
      className={`group relative min-w-[210px] max-w-[260px] p-4 rounded-3xl border backdrop-blur-xl shadow-lg transition-all cursor-grab active:cursor-grabbing ${ringClass} ${isDark
        ? 'bg-slate-900/95 text-white'
        : 'bg-white/95 text-slate-800'
        }`}
    >
      {/* 4 points de connexion : Haut, Droite, Bas, Gauche */}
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
          <h4 className="text-xs font-bold leading-tight break-words line-clamp-2" title={label}>{label}</h4>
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
        <p className="text-lg font-extrabold my-1 font-mono">
          {category === 'client'
            ? `+${formatCurrency(amount)}`
            : formatCurrency(amount)}
        </p>
      )}

      {(subtitle || tag) && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
          <span className="min-w-0 break-words line-clamp-2" title={subtitle}>{subtitle}</span>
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

// Défini hors du composant pour éviter les re-renders inutiles de React Flow
const nodeTypes = { actor: ActorNode }

function serializeNodes(rfNodes: ActorNodeType[]): ArborescenceNode[] {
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

function serializeEdges(rfEdges: FlowEdgeType[]): ArborescenceEdge[] {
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
    apiError,
    vueFlux,
    simulationFlux,
    flowModel,
    setFicheAssocieId,
  } = useCompany()
  const vueSimulee = vueFlux === 'simulee'
  const isDark = theme === 'dark'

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

  const buildStyledEdge = useCallback(
    (
      id: string,
      source: string,
      target: string,
      sourceHandle: string | null | undefined,
      targetHandle: string | null | undefined,
      config: FlowEdgeData
    ): FlowEdgeType => ({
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

  // --- État édition d'un bloc existant ---
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [editNodeLabel, setEditNodeLabel] = useState('')
  const [editNodeBadge, setEditNodeBadge] = useState('')
  const [editNodeAmount, setEditNodeAmount] = useState('')
  const [editNodeSubtitle, setEditNodeSubtitle] = useState('')

  const openEditNodeModal = useCallback((node: ArborescenceNode | ActorNodeType) => {
    const isRfNode = 'data' in node
    const id = node.id
    const label = isRfNode ? node.data.label : node.label
    const badge = isRfNode ? node.data.badge : node.badge
    const amount = isRfNode ? node.data.amount : node.amount
    const subtitle = isRfNode ? node.data.subtitle : node.subtitle

    setEditingNodeId(id)
    setEditNodeLabel(label)
    setEditNodeBadge(badge)
    setEditNodeAmount(typeof amount === 'number' ? String(amount) : '')
    setEditNodeSubtitle(subtitle || '')
  }, [])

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
            onSelect:
              sn.category === 'person'
                ? () => setFicheAssocieId(sn.id)
                : linkedEntity
                  ? () => selectEntity(linkedEntity.id)
                  : undefined,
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
      openEditNodeModal,
      selectEntity,
      setFicheAssocieId,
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

  const [nodes, setNodes, onNodesChange] = useNodesState<ActorNodeType>(
    hydrateNodes(arborescenceNodes)
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    hydrateEdges(arborescenceEdges)
  )

  // Re-hydrate full graph when loaded from Nextcloud, reset, or when a new company entity is added
  useEffect(() => {
    setNodes(hydrateNodes(arborescenceNodes))
    setEdges(hydrateEdges(arborescenceEdges))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arborescenceVersion])

  // Keep visual props (theme, active entity ring, simulation amount) fresh without losing positions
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
            isActive: Boolean(
              linkedEntity && activeEntity?.id === linkedEntity.id
            ),
            onSelect:
              node.data.category === 'person'
                ? () => setFicheAssocieId(node.id)
                : linkedEntity
                  ? () => selectEntity(linkedEntity.id)
                  : undefined,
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
    openEditNodeModal,
    selectEntity,
    setEdges,
    setFicheAssocieId,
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
  const [newActorSubtitle, setNewActorSubtitle] = useState('')
  const [syncAsCompanyFolder, setSyncAsCompanyFolder] = useState(true)
  const [isCreatingActor, setIsCreatingActor] = useState(false)
  // Échec de création sur Nextcloud : la fenêtre reste ouverte avec l'explication
  const [erreurCreation, setErreurCreation] = useState<string | null>(null)

  // Modèle de structure (holding mère-fille, SCI, compte perso…) pour une entreprise créée sur Nextcloud
  const [acteurModeleId, setActeurModeleId] = useState('sas-operationnelle')
  const [acteurReglesExclues, setActeurReglesExclues] = useState<Set<string>>(new Set())
  const [acteurMontant, setActeurMontant] = useState('100000')
  const [acteurTmi, setActeurTmi] = useState(0.3)
  const acteurModele = MODELES_STRUCTURE.find((m) => m.id === acteurModeleId)
  const acteurParametres = {
    montant: parseFloat(acteurMontant) || 0,
    tmi: acteurTmi,
    capital: parseFloat(newActorAmount) || acteurModele?.capitalParDefaut || 0,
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

  // --- États Modale de liaison (création ou édition) ---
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
    (_: React.MouseEvent, edge: FlowEdgeType) => {
      if (edge.id.startsWith('parts-') || edge.id.startsWith('flux-')) return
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

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: ActorNodeType) => {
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
    [edges, nodes, persistArborescence]
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: FlowEdgeType[]) => {
      const deletedIds = new Set(deletedEdges.map((e) => e.id))
      const nextEdges = edges.filter((e) => !deletedIds.has(e.id))
      persistArborescence(
        serializeNodes(nodes),
        serializeEdges(nextEdges),
        undefined,
        true
      )
    },
    [edges, nodes, persistArborescence]
  )

  const handleSaveEdge = (e: React.FormEvent) => {
    e.preventDefault()
    const config: FlowEdgeData = {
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

  const fermerAjoutActeur = () => {
    setNewActorName('')
    setNewActorAmount('')
    setNewActorSubtitle('')
    setErreurCreation(null)
    setIsAddActorOpen(false)
  }

  /** Ajoute le bloc au graphe seulement, sans créer de société sur Nextcloud. */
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
          (newActorCategory === 'asset' ? 'Bien' : 'Société'),
        amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
        subtitle:
          newActorSubtitle.trim() ||
          (newActorCategory === 'asset' ? 'Bien possédé' : 'Acteur du groupe'),
        isDark,
      },
    }
    newNode.data.onEdit = () => openEditNodeModal(newNode)
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    persistArborescence(serializeNodes(nextNodes), serializeEdges(edges), undefined, true)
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
          'Marc Delattre',
          validAmount ?? 50000,
          acteurModele
            ? (acteurModele.taxRegime as TaxRegime)
            : resolvedType === 'Holding'
              ? 'IS - Régime Mère-Fille'
              : 'IS Standard',
          '',
          validAmount ?? 20000,
          newActorSubtitle.trim() || acteurModele?.accroche,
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
              subtitle:
                newActorSubtitle.trim() ||
                `${created.taxRegime} : ${created.taxRate}%`,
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
              : "La société n'a pas pu être créée sur Nextcloud (voir le message d'erreur)."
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

    const parsedAmount = editNodeAmount !== '' ? Number(editNodeAmount) : undefined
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

  // Le bloc « État » n'existe qu'à l'affichage : on garde nous-mêmes ses dimensions mesurées,
  // sinon React Flow le laisse masqué et n'affiche pas les flèches qui y arrivent.
  const [etatMesure, setEtatMesure] = useState<{ width: number; height: number } | undefined>()
  const handleNodesChange = useCallback(
    (changes: NodeChangeset<ActorNodeType>) => {
      const etat = changes.getForNode(ETAT_NODE_ID)
      for (const c of etat) if (c.type === 'dimensions' && c.dimensions) setEtatMesure(c.dimensions)
      if (etat.length) changes.removeForNode(ETAT_NODE_ID)
      onNodesChange(changes)
    },
    [onNodesChange]
  )

  // --- Affichage : parts (vue neutre) ou argent qui circule (vue simulée), jamais enregistrés ---
  const affichage = useMemo(() => {
    const centre = (id: string, liste: ActorNodeType[]) => {
      const n = liste.find((x) => x.id === id)
      return n ? { x: n.position.x + 115, y: n.position.y + 55 } : null
    }
    const poignees = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const dx = b.x - a.x
      const dy = b.y - a.y
      if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? ['right', 'left'] : ['left', 'right']
      return dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']
    }

    // Deux blocs reliés par plusieurs liens : un seul tracé, sinon les étiquettes se superposent
    const paire = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

    // Placement des étiquettes : position estimée au milieu du lien, et changement de côté
    // (sortie par le haut, le bas, la gauche ou la droite) si elle tombe sur une autre étiquette
    type Cote = 'top' | 'bottom' | 'left' | 'right'
    const boite = (id: string, liste: ActorNodeType[]) => {
      const n = liste.find((x) => x.id === id)
      return n
        ? { x: n.position.x, y: n.position.y, w: n.measured?.width ?? 230, h: n.measured?.height ?? 110 }
        : null
    }
    const pointDe = (b: { x: number; y: number; w: number; h: number }, c: string) =>
      c === 'left'
        ? { x: b.x, y: b.y + b.h / 2 }
        : c === 'right'
          ? { x: b.x + b.w, y: b.y + b.h / 2 }
          : c === 'top'
            ? { x: b.x + b.w / 2, y: b.y }
            : { x: b.x + b.w / 2, y: b.y + b.h }
    const milieu = (src: string, tgt: string, sh: string, th: string, liste: ActorNodeType[]) => {
      const a = boite(src, liste)
      const b = boite(tgt, liste)
      if (!a || !b) return null
      const p = pointDe(a, sh)
      const q = pointDe(b, th)
      const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
      if (sh === th) {
        // Lien en « crochet » (smoothstep) : il passe à 20 px au-delà du côté choisi
        if (sh === 'top') m.y = Math.min(p.y, q.y) - 20
        if (sh === 'bottom') m.y = Math.max(p.y, q.y) + 20
        if (sh === 'left') m.x = Math.min(p.x, q.x) - 20
        if (sh === 'right') m.x = Math.max(p.x, q.x) + 20
      }
      return m
    }
    const occupees: { x: number; y: number; w: number; h: number }[] = []
    const largeur = (texte: string) => texte.length * 6.2 + 20
    const libre = (m: { x: number; y: number }, w: number) =>
      occupees.every((o) => Math.abs(o.x - m.x) >= (o.w + w) / 2 + 4 || Math.abs(o.y - m.y) >= (o.h + 22) / 2 + 4)
    /** Les blocs eux-mêmes : une étiquette ne doit pas tomber dessus. */
    const reserverBlocs = (liste: ActorNodeType[]) => {
      for (const n of liste) {
        const b = boite(n.id, liste)
        if (b) occupees.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h })
      }
    }
    const reserver = (m: { x: number; y: number }, w: number) => occupees.push({ x: m.x, y: m.y, w, h: 22 })
    /** Choisit les côtés de sortie et d'arrivée d'un lien pour que son étiquette ne recouvre rien. */
    const placer = (src: string, tgt: string, texte: string, liste: ActorNodeType[]) => {
      const a = centre(src, liste)
      const b = centre(tgt, liste)
      if (!a || !b) return null
      const w = largeur(texte)
      const [sh, th] = poignees(a, b) as [Cote, Cote]
      const options: [Cote, Cote, EdgeCurveType][] = [
        [sh, th, 'default'],
        ['top', 'top', 'smoothstep'],
        ['bottom', 'bottom', 'smoothstep'],
        ['left', 'left', 'smoothstep'],
        ['right', 'right', 'smoothstep'],
      ]
      for (const [s1, t1, courbe] of options) {
        const m = milieu(src, tgt, s1, t1, liste)
        if (m && libre(m, w)) {
          reserver(m, w)
          return { sh: s1, th: t1, courbe }
        }
      }
      const m = milieu(src, tgt, sh, th, liste)
      if (m) reserver(m, w)
      return { sh, th, courbe: 'default' as EdgeCurveType }
    }

    if (!vueSimulee) {
      // Les parts s'ajoutent à l'étiquette d'un lien déjà dessiné entre les deux blocs
      const manuels = new Set(edges.map((e) => paire(e.source, e.target)))
      const annotations = new Map<string, string[]>()
      const partsEdges: FlowEdgeType[] = []
      const dejaTraces = new Set<string>()
      for (const [societe, detenteurs] of Object.entries(flowModel.parts)) {
        for (const [holder, pct] of Object.entries(detenteurs)) {
          const a = centre(holder, nodes)
          const b = centre(societe, nodes)
          if (!a || !b || !(pct > 0)) continue
          const texte = `Détient ${pct.toLocaleString('fr-FR')} %`
          const k = paire(holder, societe)
          if (manuels.has(k)) {
            annotations.set(k, [...(annotations.get(k) ?? []), texte])
            continue
          }
          if (dejaTraces.has(k)) continue
          dejaTraces.add(k)
          const [sh, th] = poignees(a, b)
          partsEdges.push({
            ...buildStyledEdge(`parts-${holder}-${societe}`, holder, societe, sh, th, {
              flowType: texte,
              color: '#94A3B8',
              lineStyle: 'dashed',
              curveType: 'default',
              animated: false,
            }),
            deletable: false,
            selectable: false,
          })
        }
      }
      const annotes = new Set<string>()
      const manuelsAffiches = edges.map((e) => {
        const k = paire(e.source, e.target)
        const extra = annotations.get(k)
        // Une seule fois par paire, même s'il y a plusieurs liens dessinés
        if (!extra || annotes.has(k)) return e
        annotes.add(k)
        return { ...e, label: `${e.label ?? ''} • ${extra.join(' • ')}` }
      })
      // Les étiquettes des liens dessinés restent où elles sont ; celles des parts les évitent
      reserverBlocs(nodes)
      for (const e of manuelsAffiches) {
        const a = centre(e.source, nodes)
        const b = centre(e.target, nodes)
        if (!a || !b) continue
        const [ds, dt] = poignees(a, b)
        const m = milieu(e.source, e.target, e.sourceHandle ?? ds, e.targetHandle ?? dt, nodes)
        if (m) reserver(m, largeur(String(e.label ?? '')))
      }
      const partsPlaces = partsEdges.map((e) => {
        const pl = placer(e.source, e.target, String(e.label ?? ''), nodes)
        if (!pl) return e
        return { ...e, sourceHandle: pl.sh, targetHandle: pl.th, type: pl.courbe }
      })
      return { nodes, edges: [...manuelsAffiches, ...partsPlaces] }
    }

    // Vue simulée : montants calculés sur les blocs + bloc « État »
    const r = simulationFlux
    const maxY = nodes.reduce((m, n) => Math.max(m, n.position.y), 0)
    const moyX = nodes.length ? nodes.reduce((t, n) => t + n.position.x, 0) / nodes.length : 0
    const etat: ActorNodeType = {
      id: ETAT_NODE_ID,
      type: 'actor',
      position: { x: moyX, y: maxY + 220 },
      draggable: false,
      selectable: false,
      measured: etatMesure,
      data: {
        label: 'État',
        category: 'etat',
        badge: 'Impôts',
        amount: r.totaux.totalPrelevements,
        subtitle: `IS ${formatCurrency(r.totaux.is)} • IR+PS ${formatCurrency(r.totaux.ir + r.totaux.prelevementsSociaux)} • Cotis. ${formatCurrency(r.totaux.cotisations)}`,
        isDark,
      },
    }
    const simNodes: ActorNodeType[] = nodes.map((n) => {
      const soc = r.societes[n.id]
      const per = r.personnes[n.id]
      if (n.id === 'client-input')
        return { ...n, data: { ...n.data, amount: flowModel.chiffreAffaires, subtitle: "Chiffre d'affaires annuel" } }
      if (soc)
        return {
          ...n,
          data: {
            ...n.data,
            amount: soc.tresorerieConservee,
            subtitle: `Gardé • IS ${formatCurrency(soc.is)}`,
            tag: soc.dividendesVerses > 0 ? `Versé ${formatCurrency(soc.dividendesVerses)}` : undefined,
          },
        }
      if (per)
        return {
          ...n,
          data: {
            ...n.data,
            amount: per.netDisponible,
            subtitle: 'Net disponible / an',
            tag: per.besoinNetAnnuel > 0 ? (per.manque > 0 ? 'Besoin non couvert' : 'Besoin couvert ✓') : undefined,
          },
        }
      return n
    })
    const tous = [...simNodes, etat]
    const couleurs: Record<TypeFlux, string> = {
      ca: '#10B981',
      salaire: '#8B5CF6',
      avantage: '#EC4899',
      prestations: '#3B82F6',
      loyer: '#F59E0B',
      dividende: '#6366F1',
      foncier: '#14B8A6',
      impot: '#EF4444',
    }
    // Flux regroupés par sens (source → cible) : une flèche par paire, étiquette combinée
    const groupes = new Map<string, { source: string; target: string; montant: number; parts: { type: TypeFlux; label: string; montant: number }[] }>()
    for (const f of r.flux) {
      const k = `${f.source}>${f.target}`
      const g = groupes.get(k) ?? { source: f.source, target: f.target, montant: 0, parts: [] }
      g.montant += f.montant
      g.parts.push({ type: f.type, label: f.label, montant: f.montant })
      groupes.set(k, g)
    }
    const max = Math.max(1, ...[...groupes.values()].map((g) => g.montant))
    reserverBlocs(tous)
    const fluxEdges: FlowEdgeType[] = []
    for (const [k, g] of groupes) {
      const texte = g.parts.length > 1
        ? g.parts.map((x) => `${x.label} ${formatCurrency(x.montant)}`).join(' + ')
        : `${g.parts[0].label} • ${formatCurrency(g.montant)}`
      const pl = placer(g.source, g.target, texte, tous)
      if (!pl) continue
      const { sh, th } = pl
      const principal = [...g.parts].sort((x, y) => y.montant - x.montant)[0]
      const toutImpot = g.parts.every((x) => x.type === 'impot')
      const e = buildStyledEdge(`flux-${k}`, g.source, g.target, sh, th, {
        flowType: g.parts.map((x) => (g.parts.length > 1 ? `${x.label} ${formatCurrency(x.montant)}` : x.label)).join(' + '),
        amount: g.parts.length > 1 ? undefined : formatCurrency(g.montant),
        color: couleurs[principal.type],
        lineStyle: toutImpot ? 'dashed' : 'solid',
        curveType: pl.courbe,
        animated: true,
      })
      fluxEdges.push({
        ...e,
        deletable: false,
        selectable: false,
        style: { ...e.style, strokeWidth: 1.5 + 9 * Math.sqrt(g.montant / max), strokeDasharray: toutImpot ? '6 6' : undefined },
      })
    }
    return { nodes: tous, edges: fluxEdges }
  }, [buildStyledEdge, edges, etatMesure, flowModel, isDark, nodes, simulationFlux, vueSimulee])

  return (
    <div
      className={`relative flex-1 min-h-[460px] lg:min-h-0 h-full w-full rounded-3xl overflow-hidden border ${isDark
        ? 'bg-slate-950 border-slate-800'
        : 'bg-slate-50 border-slate-200'
        }`}
    >
      <ReactFlow
        nodes={affichage.nodes}
        edges={affichage.edges}
        nodeTypes={nodeTypes}
        nodesConnectable={!vueSimulee}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onConnect={openEdgeModalForConnection}
        onEdgeClick={openEdgeModalForEdit}
        connectionMode={ConnectionMode.Loose}
        forceColorMode={isDark ? 'dark' : 'light'}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        deleteKeyCode={['Backspace', 'Delete']}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.2}
          color={isDark ? '#334155' : '#CBD5E1'}
        />

        {/* Zoom / Dézoom / Recentrage */}
        <Controls showInteractive={false} />

        <MiniMap
          pannable
          zoomable
          style={{ marginBottom: 28, width: 160, height: 110 }}
          nodeColor={(node) => {
            const cat = (node.data as ActorNodeData)?.category
            if (cat === 'holding') return '#F59E0B'
            if (cat === 'asset') return '#10B981'
            if (cat === 'person') return '#8B5CF6'
            if (cat === 'etat') return '#EF4444'
            return '#6366F1'
          }}
        />

        {/* Top-Right Controls: Nextcloud Sync Badge + Reset + Add Actor */}
        <Panel position="top-right" className="flex items-center gap-2">
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-[11px] font-semibold border backdrop-blur-md ${isDark
              ? 'bg-slate-900/85 border-slate-700 text-slate-300'
              : 'bg-white/90 border-slate-200 text-slate-600'
              }`}
            title="État sauvegardé automatiquement dans /NEXUS-ERP/Companies/.arborescence.json"
          >
            {isSavingArborescence ? (
              <>
                <Loader2 size={13} className="animate-spin text-indigo-500" />
                <span>Sauvegarde Nextcloud...</span>
              </>
            ) : (
              <>
                <Cloud size={13} className="text-emerald-500" />
                <span>Sauvegardé Nextcloud</span>
              </>
            )}
          </div>


          <button
            id="arborescence-add-actor-btn"
            type="button"
            onClick={() => {
              setErreurCreation(null)
              setIsAddActorOpen(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Plus size={16} />
            Ajouter un acteur
          </button>
        </Panel>

        <Panel position="top-left" className="hidden xl:block max-w-[calc(100%-380px)] min-w-[240px]">
          <div
            className={`px-3 py-1.5 rounded-xl text-[11px] leading-snug font-medium border backdrop-blur-md ${isDark
              ? 'bg-slate-900/80 border-slate-700 text-slate-300'
              : 'bg-white/85 border-slate-200 text-slate-600'
              }`}
          >
            {vueSimulee
              ? "Vue simulée : flux annuels calculés • clique sur un associé pour ses avantages"
              : "Glissez d'un point bleu à un autre pour créer un flux • clique sur un associé pour sa situation"}
          </div>
        </Panel>
      </ReactFlow>

      {/* --- Modale : Ajouter un acteur --- */}
      {isAddActorOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => void handleAddActor(e)}
            className={`w-full ${avecModele ? 'max-w-2xl' : 'max-w-md'} max-h-full overflow-y-auto custom-scrollbar rounded-3xl p-6 shadow-2xl border ${isDark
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

            {/* Choix Entreprise / Bien possédé / Personne */}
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
                  label: 'Bien possédé',
                  defaultBadge: 'Immobilier',
                  icon: Home,
                },
                {
                  id: 'person',
                  label: 'Personne',
                  defaultBadge: 'Associé',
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
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${newActorCategory === id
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
                      ? 'Ex : Appartement Lyon, Compte-titres...'
                      : 'Ex : SARL Conseil'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Badge / Statut
                  </label>
                  <input
                    type="text"
                    value={newActorBadge}
                    onChange={(e) => setNewActorBadge(e.target.value)}
                    placeholder="SAS, SCI, Bien..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Solde / Valeur (€)
                  </label>
                  <input
                    type="number"
                    value={newActorAmount}
                    onChange={(e) => setNewActorAmount(e.target.value)}
                    placeholder="Ex : 150000"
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
                  value={newActorSubtitle}
                  onChange={(e) => setNewActorSubtitle(e.target.value)}
                  placeholder="Ex : Locaux commerciaux, Filiale..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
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
                    Créer aussi la société et son dossier fichiers sur Nextcloud
                  </span>
                </label>
              )}

              {avecModele && (
                <div className="space-y-4 pt-2">
                  <ModeleGrid modeleId={acteurModeleId} onChoisir={choisirModeleActeur} isDark={isDark} compact />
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
              <div className="mt-5 p-3 rounded-2xl border border-red-200 bg-red-50 text-red-700 text-xs space-y-2">
                <p className="font-semibold">{erreurCreation}</p>
                <p>
                  Le serveur nexus-erp-api et Nextcloud doivent être démarrés pour créer une société. En attendant, vous pouvez
                  ajouter le bloc au graphe seul, mais sans serveur il disparaîtra au rechargement de la page.
                </p>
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
                {isCreatingActor ? 'Création...' : 'Ajouter au graphe'}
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
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${isDark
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
                Supprimer ce bloc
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
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${isDark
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

            {/* Presets rapides */}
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
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${edgeFlowType === preset.label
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

            {/* Libellé personnalisé + Montant */}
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

            {/* Couleur du trait */}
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

            {/* Style et forme du trait */}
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

            {/* Animation */}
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

// Export principal encapsulé dans ReactFlowProvider
export const GroupFlowNetworkView: React.FC<GroupFlowNetworkViewProps> = (
  props
) => (
  <ReactFlowProvider>
    <GroupFlowNetworkInner {...props} />
  </ReactFlowProvider>
)
