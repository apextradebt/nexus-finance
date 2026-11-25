import React, { useState, useCallback, useMemo } from 'react'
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
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'

// --- Types ---

type ActorCategory = 'holding' | 'company' | 'asset' | 'person' | 'client'
type EdgeStyleType = 'solid' | 'dashed' | 'dotted'
type EdgeCurveType = 'default' | 'smoothstep' | 'straight'

interface ActorNodeData extends Record<string, unknown> {
  label: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  tag?: string
  isDark: boolean
  isActive?: boolean
  onSelect?: () => void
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
  { id: 'gain', label: 'Gain / Revenu', color: '#10B981', style: 'solid' as EdgeStyleType, animated: true },
  { id: 'rentree', label: 'Rentrée trésorerie', color: '#3B82F6', style: 'dashed' as EdgeStyleType, animated: true },
  { id: 'depense', label: 'Dépense / Charge', color: '#EF4444', style: 'solid' as EdgeStyleType, animated: false },
  { id: 'dividende', label: 'Remontée dividendes', color: '#6366F1', style: 'dashed' as EdgeStyleType, animated: true },
  { id: 'reinvest', label: 'Réinvestissement', color: '#F59E0B', style: 'dotted' as EdgeStyleType, animated: true },
  { id: 'loyer', label: 'Loyer / Redevance', color: '#8B5CF6', style: 'solid' as EdgeStyleType, animated: false },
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
  const { label, category, badge, amount, subtitle, tag, isDark, isActive, onSelect } = data

  const badgeColors: Record<ActorCategory, string> = {
    holding: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    company: 'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]',
    asset: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]',
    person: 'bg-purple-100 text-purple-800 border-purple-200',
    client: 'bg-amber-100 text-amber-800 border-amber-200',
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
    if (category === 'holding') return <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
    if (category === 'asset') return <Home size={14} className="text-emerald-500" />
    if (category === 'person') return <User size={14} className="text-purple-500" />
    if (category === 'client') return <Zap size={14} className="text-amber-500" />
    return <Building2 size={14} className="text-indigo-500" />
  }

  return (
    <div
      onClick={onSelect}
      className={`relative min-w-[210px] max-w-[260px] p-4 rounded-3xl border backdrop-blur-xl shadow-lg transition-all cursor-grab active:cursor-grabbing ${ringClass} ${isDark ? 'bg-slate-900/95 text-white' : 'bg-white/95 text-slate-800'
        }`}
    >
      {/* 4 points de connexion : Haut, Droite, Bas, Gauche */}
      <Handle id="top" type="source" position={Position.Top} className={handleBaseClass} />
      <Handle id="right" type="source" position={Position.Right} className={handleBaseClass} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={handleBaseClass} />
      <Handle id="left" type="source" position={Position.Left} className={handleBaseClass} />

      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderIcon()}
          <h4 className="text-xs font-bold truncate">{label}</h4>
        </div>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border shrink-0 ${badgeColors[category]}`}>
          {badge}
        </span>
      </div>

      {typeof amount === 'number' && (
        <p className="text-lg font-extrabold my-1 font-mono">
          {category === 'client' ? `+${formatCurrency(amount)}` : formatCurrency(amount)}
        </p>
      )}

      {(subtitle || tag) && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
          <span className="truncate">{subtitle}</span>
          {tag && <span className="text-indigo-500 dark:text-indigo-400 font-semibold shrink-0">{tag}</span>}
        </div>
      )}
    </div>
  )
}

// Défini hors du composant pour éviter les re-renders inutiles de React Flow
const nodeTypes = { actor: ActorNode }

// --- Composant interne React Flow ---

const GroupFlowNetworkInner: React.FC<GroupFlowNetworkViewProps> = ({
  theme = 'light',
  onSelectNode,
}) => {
  const { entities, activeEntity, setActiveEntityId, simulationAmount } = useCompany()
  const isDark = theme === 'dark'

  const holding = entities.find((e) => e.type === 'Holding') || entities[0]
  const sasInfo = entities.find((e) => e.id === 'ent-sas-info') || entities[1]
  const sasHorlo = entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2]
  const sci = entities.find((e) => e.type === 'SCI') || entities[3]

  const selectEntity = useCallback(
    (id?: string) => {
      if (!id) return
      setActiveEntityId(id)
      onSelectNode?.(id)
    },
    [setActiveEntityId, onSelectNode]
  )

  // Nœuds initiaux
  const initialNodes: ActorNodeType[] = useMemo(
    () => [
      {
        id: 'client-input',
        type: 'actor',
        position: { x: 40, y: 40 },
        data: {
          label: "Flux d'entrée client",
          category: 'client',
          badge: 'Entrée',
          amount: simulationAmount,
          subtitle: 'Simulation mensuelle',
          isDark,
        },
      },
      {
        id: holding?.id || 'holding',
        type: 'actor',
        position: { x: 340, y: 30 },
        data: {
          label: holding?.name || 'Holding Nexus',
          category: 'holding',
          badge: 'Mère',
          amount: holding?.revolutBalance ?? 0,
          subtitle: 'IS : 1.25% (Mère-Fille)',
          isDark,
          isActive: activeEntity?.id === holding?.id,
          onSelect: () => selectEntity(holding?.id),
        },
      },
      {
        id: 'dirigeant',
        type: 'actor',
        position: { x: 660, y: 40 },
        data: {
          label: 'Marc Delattre',
          category: 'person',
          badge: 'Dirigeant',
          subtitle: 'Dirigeant Associé',
          tag: 'Dividendes + Salaire',
          isDark,
        },
      },
      {
        id: sasInfo?.id || 'sas-info',
        type: 'actor',
        position: { x: 60, y: 300 },
        data: {
          label: sasInfo?.name || 'SAS Informatique',
          category: 'company',
          badge: 'SAS',
          amount: sasInfo?.revolutBalance ?? 0,
          subtitle: 'IS Standard : 25%',
          tag: 'Prestations IT',
          isDark,
          isActive: activeEntity?.id === sasInfo?.id,
          onSelect: () => selectEntity(sasInfo?.id),
        },
      },
      {
        id: sasHorlo?.id || 'sas-horlo',
        type: 'actor',
        position: { x: 350, y: 300 },
        data: {
          label: sasHorlo?.name || 'SAS Horlogerie',
          category: 'company',
          badge: 'SAS',
          amount: sasHorlo?.revolutBalance ?? 0,
          subtitle: 'IS Standard : 25%',
          tag: 'Horlogerie',
          isDark,
          isActive: activeEntity?.id === sasHorlo?.id,
          onSelect: () => selectEntity(sasHorlo?.id),
        },
      },
      {
        id: sci?.id || 'sci',
        type: 'actor',
        position: { x: 640, y: 300 },
        data: {
          label: sci?.name || 'SCI Patrimoine',
          category: 'asset',
          badge: 'SCI',
          amount: sci?.revolutBalance ?? 0,
          subtitle: "Immobilier d'exploitation",
          tag: 'Patrimoine',
          isDark,
          isActive: activeEntity?.id === sci?.id,
          onSelect: () => selectEntity(sci?.id),
        },
      },
    ],
    // Initialisation au montage
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const buildStyledEdge = (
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
    label: config.amount ? `${config.flowType} • ${config.amount}` : config.flowType,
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
  })

  const initialEdges: FlowEdgeType[] = useMemo(
    () => [
      buildStyledEdge('e-sasinfo-holding', sasInfo?.id || 'sas-info', holding?.id || 'holding', 'top', 'bottom', {
        flowType: 'Dividendes 95% exo',
        color: '#6366F1',
        lineStyle: 'dashed',
        curveType: 'default',
        animated: true,
      }),
      buildStyledEdge('e-sashorlo-holding', sasHorlo?.id || 'sas-horlo', holding?.id || 'holding', 'top', 'bottom', {
        flowType: 'Remontée dividendes',
        color: '#6366F1',
        lineStyle: 'dashed',
        curveType: 'default',
        animated: true,
      }),
      buildStyledEdge('e-holding-sci', holding?.id || 'holding', sci?.id || 'sci', 'bottom', 'top', {
        flowType: 'Réinvestissement',
        color: '#10B981',
        lineStyle: 'dashed',
        curveType: 'default',
        animated: true,
      }),
      buildStyledEdge('e-holding-dirigeant', holding?.id || 'holding', 'dirigeant', 'right', 'left', {
        flowType: 'Rémunération',
        color: '#8B5CF6',
        lineStyle: 'dotted',
        curveType: 'default',
        animated: true,
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const [nodes, setNodes, onNodesChange] = useNodesState<ActorNodeType>(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(initialEdges)

  // --- États Modale d'ajout d'acteur ---
  const [isAddActorOpen, setIsAddActorOpen] = useState(false)
  const [newActorName, setNewActorName] = useState('')
  const [newActorCategory, setNewActorCategory] = useState<'company' | 'asset' | 'person'>('company')
  const [newActorBadge, setNewActorBadge] = useState('SAS')
  const [newActorAmount, setNewActorAmount] = useState('')
  const [newActorSubtitle, setNewActorSubtitle] = useState('')

  // --- États Modale de liaison (création ou édition) ---
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null)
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

  const openEdgeModalForEdit = useCallback((_: React.MouseEvent, edge: FlowEdgeType) => {
    setPendingConnection(null)
    setEditingEdgeId(edge.id)
    setEdgeFlowType(edge.data?.flowType || 'Flux')
    setEdgeAmount(edge.data?.amount || '')
    setEdgeColor(edge.data?.color || '#6366F1')
    setEdgeLineStyle(edge.data?.lineStyle || 'solid')
    setEdgeCurveType(edge.data?.curveType || 'default')
    setEdgeAnimated(edge.data?.animated ?? true)
  }, [])

  const closeEdgeModal = () => {
    setPendingConnection(null)
    setEditingEdgeId(null)
  }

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
      setEdges((eds) => addEdge(newEdge, eds))
    } else if (editingEdgeId) {
      setEdges((eds) =>
        eds.map((ed) =>
          ed.id === editingEdgeId
            ? buildStyledEdge(ed.id, ed.source, ed.target, ed.sourceHandle, ed.targetHandle, config)
            : ed
        )
      )
    }

    closeEdgeModal()
  }

  const handleDeleteEdge = () => {
    if (!editingEdgeId) return
    setEdges((eds) => eds.filter((e) => e.id !== editingEdgeId))
    closeEdgeModal()
  }

  const handleAddActor = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newActorName.trim()) return

    const id = `actor-${Date.now()}`
    const parsedAmount = newActorAmount ? Number(newActorAmount) : undefined

    const newNode: ActorNodeType = {
      id,
      type: 'actor',
      position: {
        x: 250 + Math.round(Math.random() * 140),
        y: 160 + Math.round(Math.random() * 120),
      },
      data: {
        label: newActorName.trim(),
        category: newActorCategory,
        badge: newActorBadge.trim() || (newActorCategory === 'asset' ? 'Bien' : 'Société'),
        amount: Number.isFinite(parsedAmount) ? parsedAmount : undefined,
        subtitle: newActorSubtitle.trim() || (newActorCategory === 'asset' ? 'Bien possédé' : 'Acteur du groupe'),
        isDark,
      },
    }

    setNodes((nds) => [...nds, newNode])
    setNewActorName('')
    setNewActorAmount('')
    setNewActorSubtitle('')
    setIsAddActorOpen(false)
  }

  return (
    <div
      className={`relative flex-1 min-h-[620px] w-full rounded-3xl overflow-hidden border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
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
          nodeColor={(node) => {
            const cat = (node.data as ActorNodeData)?.category
            if (cat === 'holding') return '#F59E0B'
            if (cat === 'asset') return '#10B981'
            if (cat === 'person') return '#8B5CF6'
            return '#6366F1'
          }}
        />

        {/* Bouton "+" pour ajouter un acteur */}
        <Panel position="top-right" className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddActorOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Plus size={16} />
            Ajouter un acteur
          </button>
        </Panel>

        <Panel position="top-left">
          <div
            className={`px-3 py-1.5 rounded-xl text-[11px] font-medium border backdrop-blur-md ${isDark
                ? 'bg-slate-900/80 border-slate-700 text-slate-300'
                : 'bg-white/85 border-slate-200 text-slate-600'
              }`}
          >
            Glissez d&apos;un point bleu à un autre pour créer un flux • Cliquez sur un lien pour le modifier
          </div>
        </Panel>
      </ReactFlow>

      {/* --- Modale : Ajouter un acteur --- */}
      {isAddActorOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleAddActor}
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Nouvel acteur</h3>
              <button
                type="button"
                onClick={() => setIsAddActorOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {/* Choix Entreprise / Bien possédé / Personne */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { id: 'company', label: 'Entreprise', defaultBadge: 'SAS', icon: Building2 },
                { id: 'asset', label: 'Bien possédé', defaultBadge: 'Immobilier', icon: Home },
                { id: 'person', label: 'Personne', defaultBadge: 'Associé', icon: User },
              ].map(({ id, label, defaultBadge, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setNewActorCategory(id as 'company' | 'asset' | 'person')
                    setNewActorBadge(defaultBadge)
                  }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border text-xs font-semibold transition-all ${newActorCategory === id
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
                  placeholder={newActorCategory === 'asset' ? 'Ex : Appartement Lyon, Compte-titres...' : 'Ex : SARL Conseil'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Badge / Statut</label>
                  <input
                    type="text"
                    value={newActorBadge}
                    onChange={(e) => setNewActorBadge(e.target.value)}
                    placeholder="SAS, SCI, Bien..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Solde / Valeur (€)</label>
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
                <label className="block text-xs font-semibold mb-1">Description courte (optionnel)</label>
                <input
                  type="text"
                  value={newActorSubtitle}
                  onChange={(e) => setNewActorSubtitle(e.target.value)}
                  placeholder="Ex : Locaux commerciaux, Filiale..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => setIsAddActorOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Ajouter au graphe
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- Modale : Configurer / Modifier une liaison --- */}
      {isEdgeModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveEdge}
            className={`w-full max-w-md rounded-3xl p-6 shadow-2xl border ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">
                {editingEdgeId ? 'Modifier la liaison' : 'Type de liaison'}
              </h3>
              <button
                type="button"
                onClick={closeEdgeModal}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {/* Presets rapides */}
            <div className="mb-4">
              <label className="block text-xs font-semibold mb-2">Type de flux</label>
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
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${edgeFlowType === preset.label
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
                <label className="block text-xs font-semibold mb-1">Libellé</label>
                <input
                  type="text"
                  required
                  value={edgeFlowType}
                  onChange={(e) => setEdgeFlowType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Montant (optionnel)</label>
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
              <label className="block text-xs font-semibold mb-2">Couleur du trait</label>
              <div className="flex items-center gap-2 flex-wrap">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setEdgeColor(swatch)}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                    style={{ backgroundColor: swatch }}
                  >
                    {edgeColor === swatch && <Check size={14} className="text-white" />}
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
                <label className="block text-xs font-semibold mb-1">Style du trait</label>
                <select
                  value={edgeLineStyle}
                  onChange={(e) => setEdgeLineStyle(e.target.value as EdgeStyleType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                >
                  <option value="solid" className="text-slate-900">Continu</option>
                  <option value="dashed" className="text-slate-900">Tirets</option>
                  <option value="dotted" className="text-slate-900">Pointillés</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Forme du lien</label>
                <select
                  value={edgeCurveType}
                  onChange={(e) => setEdgeCurveType(e.target.value as EdgeCurveType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                >
                  <option value="default" className="text-slate-900">Courbe (Bézier)</option>
                  <option value="smoothstep" className="text-slate-900">Angle droit</option>
                  <option value="straight" className="text-slate-900">Ligne droite</option>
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
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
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
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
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
export const GroupFlowNetworkView: React.FC<GroupFlowNetworkViewProps> = (props) => (
  <ReactFlowProvider>
    <GroupFlowNetworkInner {...props} />
  </ReactFlowProvider>
)