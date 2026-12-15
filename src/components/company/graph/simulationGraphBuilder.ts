import {
  ETAT_NODE_ID,
  FLOW_TYPE_META,
  formatEuros,
  inferFlowTypeFromLegacyLabel,
  type ScenarioParams,
  type SimulationResult,
} from '../../../engine'
import {
  buildStyledFlowEdge,
  computeDirectionalHandles,
  type ActorNodeType,
  type FlowEdgeType,
} from './graphHelpers'

interface BuildSimulationDisplayGraphParams {
  nodes: ActorNodeType[]
  edges: FlowEdgeType[]
  simulationResult: SimulationResult
  scenarioParams: ScenarioParams
  simulationAmount: number
  isDark: boolean
  etatMesure?: { width: number; height: number }
  onInspectActor: (actorId: string) => void
}

export function buildSimulationDisplayGraph({
  nodes,
  edges,
  simulationResult,
  scenarioParams,
  simulationAmount,
  isDark,
  etatMesure,
  onInspectActor,
}: BuildSimulationDisplayGraphParams): {
  nodes: ActorNodeType[]
  edges: FlowEdgeType[]
} {
  const simNodes: ActorNodeType[] = nodes.map((n) => {
    const account = simulationResult.accountsByActorId[n.id]
    if (n.id === 'client-input') {
      return {
        ...n,
        data: {
          ...n.data,
          amount: scenarioParams.globalRevenue ?? simulationAmount,
          isSimulation: true,
          onSelect: () => onInspectActor(n.id),
        },
      }
    }
    return {
      ...n,
      data: {
        ...n.data,
        amount:
          n.data.category === 'client'
            ? account
              ? Math.abs(account.tresorerieNette)
              : n.data.amount
            : account
              ? account.tresorerieNette
              : n.data.amount,
        isSimulation: true,
        onSelect: () => onInspectActor(n.id),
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
        onSelect: () => onInspectActor(ETAT_NODE_ID),
      },
    })
  }

  const fluxResultById = new Map(
    simulationResult.fluxResults.map((fr) => [fr.flowId, fr]),
  )
  const maxFlowAmount = Math.max(
    1,
    ...simulationResult.fluxResults.map((fr) => fr.montantBrut),
  )

  const nodePosById = new Map(allNodes.map((n) => [n.id, n.position]))
  const flowPairCounter = new Map<string, number>()

  const simEdges: FlowEdgeType[] = edges.map((edge) => {
    const data = edge.data
    if (!data) return edge

    if (data.edgeKind === 'ownership') {
      const routed = computeDirectionalHandles(
        nodePosById.get(edge.source),
        nodePosById.get(edge.target),
        0,
      )
      return {
        ...buildStyledFlowEdge({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle || routed.sourceHandle,
          targetHandle: edge.targetHandle || routed.targetHandle,
          config: {
            ...data,
            curveType: edge.sourceHandle || data.curveType !== 'default' ? data.curveType : routed.curveType,
            animated: false,
          },
          isDark,
          labelOverride: `${data.holdingPercent ?? 0} %`,
          strokeWidth: 1.5,
          opacity: 0.35,
          arrowSize: 14,
        }),
        deletable: false,
      }
    }

    const pairKey = `${edge.source}->${edge.target}`
    const parallelIndex = flowPairCounter.get(pairKey) ?? 0
    flowPairCounter.set(pairKey, parallelIndex + 1)

    const routed = computeDirectionalHandles(
      nodePosById.get(edge.source),
      nodePosById.get(edge.target),
      parallelIndex,
    )

    const fr = fluxResultById.get(edge.id)
    const ft = inferFlowTypeFromLegacyLabel(data.flowType)
    const shortLabel = FLOW_TYPE_META[ft]?.shortLabel ?? data.flowType
    const netAmount = fr ? fr.montantNetRecu : 0
    const label = `${shortLabel} • ${formatEuros(netAmount)}`
    const strokeWidth = fr
      ? Math.min(4.5, 1.5 + 3 * Math.sqrt(Math.max(0, fr.montantBrut) / maxFlowAmount))
      : 1.5

    return {
      ...buildStyledFlowEdge({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle || routed.sourceHandle,
        targetHandle: edge.targetHandle || routed.targetHandle,
        config: {
          ...data,
          curveType: edge.sourceHandle || data.curveType !== 'default' ? data.curveType : routed.curveType,
          animated: netAmount > 0,
        },
        isDark,
        labelOverride: label,
        strokeWidth,
        opacity: netAmount > 0 ? 1 : 0.45,
        arrowSize: 14,
      }),
      deletable: false,
    }
  })

  if (hasEtat) {
    const etatPos = nodePosById.get(ETAT_NODE_ID)
    for (const account of Object.values(simulationResult.accountsByActorId)) {
      const totalLevies =
        account.impotSocietes +
        account.cotisationsSociales +
        account.impotRevenu
      if (totalLevies <= 0) continue
      const routed = computeDirectionalHandles(
        nodePosById.get(account.actorId),
        etatPos,
        0,
      )
      simEdges.push({
        ...buildStyledFlowEdge({
          id: `sim-tax-${account.actorId}`,
          source: account.actorId,
          target: ETAT_NODE_ID,
          sourceHandle: routed.sourceHandle,
          targetHandle: routed.targetHandle,
          config: {
            edgeKind: 'flow',
            flowType: 'IS',
            color: '#EF4444',
            lineStyle: 'dashed',
            curveType: routed.curveType,
            animated: true,
            inspectActorId: account.actorId,
          },
          isDark,
          labelOverride: `Impôts • ${formatEuros(totalLevies)}`,
          strokeWidth: 2,
          opacity: 0.85,
          arrowSize: 14,
        }),
        deletable: false,
      })
    }
  }

  return { nodes: allNodes, edges: simEdges }
}
