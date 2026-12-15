import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addEdge,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type NodeChangeset,
} from '@xyflow/react'
import { useCompany } from '../../../context/CompanyContext'
import { ETAT_NODE_ID } from '../../../engine'
import type { FlowLinkFormResult } from '../flux/FlowLinkModal'
import {
  buildStyledFlowEdge,
  serializeGraphEdges,
  serializeGraphNodes,
  type ActorNodeType,
  type FlowEdgeData,
  type FlowEdgeType,
} from './graphHelpers'
import { buildSimulationDisplayGraph } from './simulationGraphBuilder'
import {
  decorateInteractiveEdges,
  hydrateGroupEdges,
  hydrateGroupNodes,
  resolveModalLinkContext,
} from './groupGraphHydration'
import { useGroupFlowActorActions } from './useGroupFlowActorActions'

interface UseGroupFlowGraphParams {
  isDark: boolean
  onSelectNode?: (nodeId: string) => void
}

export function useGroupFlowGraph({
  isDark,
  onSelectNode,
}: UseGroupFlowGraphParams) {
  const {
    entities,
    activeEntity,
    setActiveEntityId,
    simulationAmount,
    arborescenceNodes,
    arborescenceEdges,
    arborescenceVersion,
    isSavingArborescence,
    persistArborescence,
    resetArborescence,
    graphViewMode,
    scenarioParams,
    simulationResult,
    setInspectedItem,
    fiscalRules,
  } = useCompany()

  const isSimulation = graphViewMode === 'simulation'
  const [showMiniMap, setShowMiniMap] = useState(false)
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null)
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null)
  const [etatMesure, setEtatMesure] = useState<
    { width: number; height: number } | undefined
  >()

  const selectEntity = useCallback(
    (id?: string) => {
      if (!id) return
      if (entities.some((e) => e.id === id)) setActiveEntityId(id)
      onSelectNode?.(id)
    },
    [entities, setActiveEntityId, onSelectNode],
  )

  const onInspectActor = useCallback(
    (id: string) => setInspectedItem({ kind: 'actor', id }),
    [setInspectedItem],
  )

  const [nodes, setNodes, onNodesChange] = useNodesState<ActorNodeType>(
    hydrateGroupNodes({
      savedNodes: arborescenceNodes,
      entities,
      activeEntityId: activeEntity?.id,
      simulationAmount,
      isDark,
      isSimulation,
      selectEntity,
      onInspectActor,
      onEditNode: setEditingNodeId,
    }),
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    hydrateGroupEdges(arborescenceEdges, isDark, arborescenceNodes),
  )

  useEffect(() => {
    setNodes(
      hydrateGroupNodes({
        savedNodes: arborescenceNodes,
        entities,
        activeEntityId: activeEntity?.id,
        simulationAmount,
        isDark,
        isSimulation,
        selectEntity,
        onInspectActor,
        onEditNode: setEditingNodeId,
      }),
    )
    setEdges(hydrateGroupEdges(arborescenceEdges, isDark, arborescenceNodes))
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
            isActive: Boolean(linkedEntity && activeEntity?.id === linkedEntity.id),
            onSelect: () => {
              if (linkedEntity) selectEntity(linkedEntity.id)
              onInspectActor(node.id)
            },
            onEdit:
              node.id === 'client-input'
                ? undefined
                : () => setEditingNodeId(node.id),
          },
        }
      }),
    )

    setEdges((currEdges) =>
      currEdges.map((edge) =>
        edge.data
          ? buildStyledFlowEdge({
              id: edge.id,
              source: edge.source,
              target: edge.target,
              sourceHandle: edge.sourceHandle,
              targetHandle: edge.targetHandle,
              config: edge.data,
              isDark,
            })
          : edge,
      ),
    )
  }, [
    activeEntity?.id,
    entities,
    isDark,
    isSimulation,
    onInspectActor,
    selectEntity,
    setEdges,
    setNodes,
    simulationAmount,
  ])

  const actorActions = useGroupFlowActorActions({
    isDark,
    nodes,
    edges,
    setNodes,
    setEdges,
    editingNodeId,
    setEditingNodeId,
    selectEntity,
  })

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
    [isSimulation, setInspectedItem],
  )

  const handleSaveLinkModal = (result: FlowLinkFormResult) => {
    const { sourceHandle: nextSourceHandle, targetHandle: nextTargetHandle, ...edgeData } = result
    const config: FlowEdgeData = { ...edgeData }
    let nextEdges = edges
    if (pendingConnection?.source && pendingConnection?.target) {
      const newEdge = buildStyledFlowEdge({
        id: `edge-${Date.now()}`,
        source: pendingConnection.source,
        target: pendingConnection.target,
        sourceHandle: nextSourceHandle ?? pendingConnection.sourceHandle,
        targetHandle: nextTargetHandle ?? pendingConnection.targetHandle,
        config,
        isDark,
      })
      nextEdges = addEdge(newEdge, edges)
      setEdges(nextEdges)
    } else if (editingEdgeId) {
      nextEdges = edges.map((ed) =>
        ed.id === editingEdgeId
          ? buildStyledFlowEdge({
              id: ed.id,
              source: ed.source,
              target: ed.target,
              sourceHandle: nextSourceHandle,
              targetHandle: nextTargetHandle,
              config,
              isDark,
            })
          : ed,
      )
      setEdges(nextEdges)
    }

    persistArborescence(serializeGraphNodes(nodes), serializeGraphEdges(nextEdges), undefined, true)
    closeEdgeModal()
  }

  const handleReconnect = useCallback(
    (oldEdge: FlowEdgeType, newConnection: Connection) => {
      if (oldEdge.id.startsWith('sim-tax-')) return
      const targetEdge = edges.find((e) => e.id === oldEdge.id)
      if (!targetEdge) return
      const nextEdges = reconnectEdge(targetEdge, newConnection, edges)
      setEdges(nextEdges)
      persistArborescence(serializeGraphNodes(nodes), serializeGraphEdges(nextEdges), undefined, false)
    },
    [edges, nodes, persistArborescence, setEdges],
  )

  const handleDeleteEdge = () => {
    if (!editingEdgeId) return
    const nextEdges = edges.filter((e) => e.id !== editingEdgeId)
    setEdges(nextEdges)
    persistArborescence(
      serializeGraphNodes(nodes),
      serializeGraphEdges(nextEdges),
      undefined,
      true,
    )
    closeEdgeModal()
  }

  const handleNodeDragStop = useCallback(
    (_event: unknown, draggedNode: ActorNodeType) => {
      if (draggedNode.id === ETAT_NODE_ID) return
      const updatedNodes = nodes.map((n) =>
        n.id === draggedNode.id ? { ...n, position: draggedNode.position } : n,
      )
      setNodes(updatedNodes)
      persistArborescence(
        serializeGraphNodes(updatedNodes),
        serializeGraphEdges(edges),
        undefined,
        false,
      )
    },
    [edges, nodes, persistArborescence, setNodes],
  )

  const handleNodesDelete = useCallback(
    (deletedNodes: ActorNodeType[]) => {
      if (isSimulation) return
      const deletedIds = new Set(deletedNodes.map((n) => n.id))
      const nextNodes = nodes.filter((n) => !deletedIds.has(n.id))
      const nextEdges = edges.filter(
        (e) => !deletedIds.has(e.source) && !deletedIds.has(e.target),
      )
      persistArborescence(
        serializeGraphNodes(nextNodes),
        serializeGraphEdges(nextEdges),
        undefined,
        true,
      )
    },
    [edges, isSimulation, nodes, persistArborescence],
  )

  const handleEdgesDelete = useCallback(
    (deletedEdges: FlowEdgeType[]) => {
      if (isSimulation) return
      const deletedIds = new Set(deletedEdges.map((e) => e.id))
      const nextEdges = edges.filter((e) => !deletedIds.has(e.id))
      persistArborescence(
        serializeGraphNodes(nodes),
        serializeGraphEdges(nextEdges),
        undefined,
        true,
      )
    },
    [edges, isSimulation, nodes, persistArborescence],
  )

  const handleNodesChange = useCallback(
    (changes: NodeChangeset<ActorNodeType>) => {
      const etatChanges = changes.getForNode(ETAT_NODE_ID)
      for (const c of etatChanges) {
        if (c.type === 'dimensions' && c.dimensions) setEtatMesure(c.dimensions)
      }
      if (etatChanges.length) changes.removeForNode(ETAT_NODE_ID)
      onNodesChange(changes)
    },
    [onNodesChange],
  )

  const handleLabelDragStop = useCallback(
    (edgeId: string, offset: { x: number; y: number } | undefined) => {
      if (edgeId.startsWith('sim-tax-')) return
      const nextEdges = edges.map((e) =>
        e.id === edgeId && e.data
          ? { ...e, data: { ...e.data, labelOffset: offset } }
          : e,
      )
      setEdges(nextEdges)
      persistArborescence(serializeGraphNodes(nodes), serializeGraphEdges(nextEdges), undefined, false)
    },
    [edges, nodes, persistArborescence, setEdges],
  )

  const displayGraph = useMemo(() => {
    const raw = isSimulation
      ? buildSimulationDisplayGraph({
          nodes,
          edges,
          simulationResult,
          scenarioParams,
          simulationAmount,
          isDark,
          etatMesure,
          onInspectActor,
        })
      : { nodes, edges }

    const handlePillClick = (edgeId: string) => {
      const target = raw.edges.find((e) => e.id === edgeId)
      if (!target) return
      if (isSimulation) {
        if (target.id.startsWith('sim-tax-') && target.data?.inspectActorId) {
          setInspectedItem({ kind: 'actor', id: target.data.inspectActorId })
        } else if (target.data?.edgeKind !== 'ownership') {
          setInspectedItem({ kind: 'edge', id: target.id })
        }
      } else {
        setPendingConnection(null)
        setEditingEdgeId(target.id)
      }
    }

    return {
      nodes: raw.nodes,
      edges: decorateInteractiveEdges(raw.edges, handleLabelDragStop, handlePillClick),
    }
  }, [
    edges,
    etatMesure,
    handleLabelDragStop,
    isDark,
    isSimulation,
    nodes,
    onInspectActor,
    scenarioParams,
    setInspectedItem,
    simulationAmount,
    simulationResult,
  ])

  const modalLinkContext = useMemo(
    () => resolveModalLinkContext(nodes, edges, pendingConnection, editingEdgeId),
    [edges, editingEdgeId, nodes, pendingConnection],
  )

  const editingNode = editingNodeId
    ? nodes.find((n) => n.id === editingNodeId) ?? null
    : null

  return {
    entities,
    fiscalRules,
    scenarioParams,
    isSimulation,
    isSavingArborescence,
    resetArborescence,
    showMiniMap,
    setShowMiniMap,
    nodes,
    edges,
    displayGraph,
    handleNodesChange,
    onEdgesChange,
    handleNodeDragStop,
    handleNodesDelete,
    handleEdgesDelete,
    handleConnect,
    handleReconnect,
    handleEdgeClick,
    modalLinkContext,
    editingEdgeId,
    handleSaveLinkModal,
    handleDeleteEdge,
    closeEdgeModal,
    editingNode,
    setEditingNodeId,
    ...actorActions,
  }
}
