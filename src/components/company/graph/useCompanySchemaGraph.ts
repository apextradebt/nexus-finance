import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
} from '@xyflow/react'
import { useCompany } from '../../../context/CompanyContext'
import { companyApi } from '../../../services/companyApi'
import { companyLocalStore } from '../../../services/companyLocalStore'
import type { ArborescenceEdge, ArborescenceNode } from '../../../types/company'
import {
  SCHEMA_FLOW_PRESETS,
  buildStarterSchema,
  serializeGraphEdges,
  serializeGraphNodes,
  type ActorNodeType,
  type FlowEdgeData,
  type FlowEdgeType,
} from './graphHelpers'
import { buildSchemaStyledEdge } from './groupGraphHydration'
import type { ActorEditValues } from './ActorEditModal'
import type { AddActorSubmitPayload } from './AddActorModal'

export function useCompanySchemaGraph(isDark: boolean) {
  const { activeEntity } = useCompany()

  const [isLoading, setIsLoading] = useState(true)
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'local'>('saved')
  const [isExpanded, setIsExpanded] = useState(false)
  const [isAddBlockOpen, setIsAddBlockOpen] = useState(false)
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null)
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null)

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeEntityIdRef = useRef(activeEntity?.id ?? '')
  activeEntityIdRef.current = activeEntity?.id ?? ''

  const hydrateNodes = useCallback(
    (savedNodes: ArborescenceNode[]): ActorNodeType[] =>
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
          showFooter: true,
          onEdit: () => setEditingNodeId(sn.id),
        },
      })),
    [isDark],
  )

  const hydrateEdges = useCallback(
    (savedEdges: ArborescenceEdge[]): FlowEdgeType[] =>
      savedEdges.map((se) =>
        buildSchemaStyledEdge(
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
          },
          isDark,
        ),
      ),
    [isDark],
  )

  const [nodes, setNodes, onNodesChange] = useNodesState<ActorNodeType>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>([])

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
        const fallback =
          companyLocalStore.getCompanySchema(entityId) ?? buildStarterSchema(activeEntity)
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

  useEffect(() => {
    setNodes((curr) =>
      curr.map((n) => ({
        ...n,
        data: { ...n.data, isDark, showFooter: true, onEdit: () => setEditingNodeId(n.id) },
      })),
    )
    setEdges((curr) =>
      curr.map((e) =>
        e.data
          ? buildSchemaStyledEdge(
              e.id,
              e.source,
              e.target,
              e.sourceHandle,
              e.targetHandle,
              e.data,
              isDark,
            )
          : e,
      ),
    )
  }, [isDark, setEdges, setNodes])

  const persistSchema = useCallback(
    (nextNodes: ActorNodeType[], nextEdges: FlowEdgeType[], immediate = false) => {
      const entityId = activeEntityIdRef.current
      const payload = {
        nodes: serializeGraphNodes(nextNodes),
        edges: serializeGraphEdges(nextEdges),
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
          if (activeEntityIdRef.current === entityId) setSyncStatus('saved')
        } catch {
          if (activeEntityIdRef.current === entityId) setSyncStatus('local')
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
    [],
  )

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: ActorNodeType) => {
      const updated = nodes.map((n) =>
        n.id === draggedNode.id ? { ...n, position: draggedNode.position } : n,
      )
      setNodes(updated)
      persistSchema(updated, edges, false)
    },
    [edges, nodes, persistSchema, setNodes],
  )

  const handleNodesDelete = useCallback(
    (deletedNodes: ActorNodeType[]) => {
      const deletedIds = new Set(deletedNodes.map((n) => n.id))
      const nextNodes = nodes.filter((n) => !deletedIds.has(n.id))
      const nextEdges = edges.filter(
        (e) => !deletedIds.has(e.source) && !deletedIds.has(e.target),
      )
      persistSchema(nextNodes, nextEdges, true)
    },
    [edges, nodes, persistSchema],
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: FlowEdgeType[]) => {
      const deletedIds = new Set(deletedEdges.map((e) => e.id))
      persistSchema(nodes, edges.filter((e) => !deletedIds.has(e.id)), true)
    },
    [edges, nodes, persistSchema],
  )

  const openEdgeModalForConnection = useCallback((connection: Connection) => {
    setEditingEdgeId(null)
    setPendingConnection(connection)
  }, [])

  const openEdgeModalForEdit = useCallback((_: React.MouseEvent, edge: FlowEdgeType) => {
    setPendingConnection(null)
    setEditingEdgeId(edge.id)
  }, [])

  const closeEdgeModal = () => {
    setPendingConnection(null)
    setEditingEdgeId(null)
  }

  const handleSaveEdge = (config: FlowEdgeData) => {
    let nextEdges = edges
    if (pendingConnection?.source && pendingConnection?.target) {
      const newEdge = buildSchemaStyledEdge(
        `edge-${Date.now()}`,
        pendingConnection.source,
        pendingConnection.target,
        pendingConnection.sourceHandle,
        pendingConnection.targetHandle,
        config,
        isDark,
      )
      nextEdges = addEdge(newEdge, edges)
      setEdges(nextEdges)
    } else if (editingEdgeId) {
      nextEdges = edges.map((ed) =>
        ed.id === editingEdgeId
          ? buildSchemaStyledEdge(
              ed.id,
              ed.source,
              ed.target,
              ed.sourceHandle,
              ed.targetHandle,
              config,
              isDark,
            )
          : ed,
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

  const handleAddBlock = (payload: AddActorSubmitPayload) => {
    const id = `block-${Date.now()}`
    const newNode: ActorNodeType = {
      id,
      type: 'schemaNode',
      position: {
        x: 160 + Math.round(Math.random() * 180),
        y: 120 + Math.round(Math.random() * 140),
      },
      data: {
        label: payload.name,
        category: payload.category,
        badge: payload.badge || 'Bloc',
        amount: payload.amount,
        subtitle: payload.subtitle,
        isDark,
        showFooter: true,
        onEdit: () => setEditingNodeId(id),
      },
    }
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    persistSchema(nextNodes, edges, true)
    setIsAddBlockOpen(false)
  }

  const handleSaveEditedNode = (values: ActorEditValues) => {
    if (!editingNodeId) return
    const nextNodes = nodes.map((n) =>
      n.id === editingNodeId
        ? {
            ...n,
            data: {
              ...n.data,
              label: values.label,
              badge: values.badge,
              amount: values.amount,
              subtitle: values.subtitle,
            },
          }
        : n,
    )
    setNodes(nextNodes)
    persistSchema(nextNodes, edges, true)
    setEditingNodeId(null)
  }

  const handleDeleteEditedNode = () => {
    if (!editingNodeId) return
    const nextNodes = nodes.filter((n) => n.id !== editingNodeId)
    const nextEdges = edges.filter(
      (e) => e.source !== editingNodeId && e.target !== editingNodeId,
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

  const editingNode = editingNodeId ? nodes.find((n) => n.id === editingNodeId) ?? null : null
  const editingEdge = editingEdgeId ? edges.find((e) => e.id === editingEdgeId) ?? null : null
  const initialEdgeConfig: FlowEdgeData = editingEdge?.data ?? {
    flowType: SCHEMA_FLOW_PRESETS[0].label,
    amount: '',
    color: SCHEMA_FLOW_PRESETS[0].color,
    lineStyle: SCHEMA_FLOW_PRESETS[0].style,
    curveType: 'default',
    animated: SCHEMA_FLOW_PRESETS[0].animated,
  }

  return {
    activeEntity,
    isLoading,
    syncStatus,
    isExpanded,
    setIsExpanded,
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    handleNodeDragStop,
    handleNodesDelete,
    handleEdgesDelete,
    isAddBlockOpen,
    setIsAddBlockOpen,
    handleAddBlock,
    editingNode,
    setEditingNodeId,
    handleSaveEditedNode,
    handleDeleteEditedNode,
    isEdgeModalOpen: pendingConnection !== null || editingEdgeId !== null,
    editingEdgeId,
    initialEdgeConfig,
    openEdgeModalForConnection,
    openEdgeModalForEdit,
    closeEdgeModal,
    handleSaveEdge,
    handleDeleteEdge,
    handleResetSchema,
  }
}
