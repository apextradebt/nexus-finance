import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyToast,
  EdgeCurveType,
} from '../../types/company'
import type { ScenarioParams } from '../../engine'
import type { ArborescenceSnapshot } from './companyContextTypes'

interface UseArborescenceMutationsParams {
  latestArboRef: MutableRefObject<ArborescenceSnapshot>
  setArborescenceNodes: Dispatch<SetStateAction<ArborescenceNode[]>>
  setArborescenceEdges: Dispatch<SetStateAction<ArborescenceEdge[]>>
  setScenarioParams: Dispatch<SetStateAction<ScenarioParams>>
  setSimulationAmountState: Dispatch<SetStateAction<number>>
  setArborescenceVersion: Dispatch<SetStateAction<number>>
  setInspectedItem: Dispatch<SetStateAction<{ kind: 'edge' | 'actor'; id: string } | null>>
  persistArborescence: (
    nodes: ArborescenceNode[],
    edges: ArborescenceEdge[],
    simAmount?: number,
    immediate?: boolean,
  ) => void
  pushToast: (type: CompanyToast['type'], message: string) => void
}

export function useArborescenceMutations({
  latestArboRef,
  setArborescenceNodes,
  setArborescenceEdges,
  setScenarioParams,
  setSimulationAmountState,
  setArborescenceVersion,
  setInspectedItem,
  persistArborescence,
  pushToast,
}: UseArborescenceMutationsParams) {
  const toggleActorRuleOverride = useCallback(
    (nodeId: string, ruleId: string, enabled: boolean) => {
      const nextNodes = latestArboRef.current.nodes.map((node) => {
        if (node.id !== nodeId) return node
        return {
          ...node,
          ruleOverrides: { ...(node.ruleOverrides ?? {}), [ruleId]: enabled },
        }
      })
      persistArborescence(
        nextNodes,
        latestArboRef.current.edges,
        latestArboRef.current.simulationAmount,
        false,
      )
    },
    [latestArboRef, persistArborescence],
  )

  const addActorRule = useCallback(
    (nodeId: string, ruleId: string) => {
      const nextNodes = latestArboRef.current.nodes.map((node) => {
        if (node.id !== nodeId) return node
        const existingIds = node.ruleIds ?? []
        const nextIds = existingIds.includes(ruleId)
          ? existingIds
          : [...existingIds, ruleId]
        return {
          ...node,
          ruleIds: nextIds,
          ruleOverrides: { ...(node.ruleOverrides ?? {}), [ruleId]: true },
        }
      })
      persistArborescence(
        nextNodes,
        latestArboRef.current.edges,
        latestArboRef.current.simulationAmount,
        false,
      )
    },
    [latestArboRef, persistArborescence],
  )

  const removeActorRule = useCallback(
    (nodeId: string, ruleId: string) => {
      const nextNodes = latestArboRef.current.nodes.map((node) => {
        if (node.id !== nodeId) return node
        const nextIds = (node.ruleIds ?? []).filter((id) => id !== ruleId)
        const nextOverrides = { ...(node.ruleOverrides ?? {}) }
        delete nextOverrides[ruleId]
        return {
          ...node,
          ruleIds: nextIds.length > 0 ? nextIds : undefined,
          ruleOverrides:
            Object.keys(nextOverrides).length > 0 ? nextOverrides : undefined,
        }
      })
      persistArborescence(
        nextNodes,
        latestArboRef.current.edges,
        latestArboRef.current.simulationAmount,
        false,
      )
    },
    [latestArboRef, persistArborescence],
  )

  const importScenarioGraph = useCallback(
    (
      nodes: ArborescenceNode[],
      edges: ArborescenceEdge[],
      scenario: ScenarioParams,
      testModeOnly: boolean,
    ) => {
      const nextSimAmt = scenario.globalRevenue ?? latestArboRef.current.simulationAmount
      setInspectedItem(null)
      setScenarioParams(scenario)
      setSimulationAmountState(nextSimAmt)

      if (testModeOnly) {
        setArborescenceNodes(nodes)
        setArborescenceEdges(edges)
        latestArboRef.current = {
          nodes,
          edges,
          simulationAmount: nextSimAmt,
          scenarioParams: scenario,
        }
        setArborescenceVersion((v) => v + 1)
        pushToast(
          'success',
          `Scénario importé en mode test (${nodes.length} acteurs, ${edges.length} liens)`,
        )
        return
      }

      latestArboRef.current = {
        nodes,
        edges,
        simulationAmount: nextSimAmt,
        scenarioParams: scenario,
      }
      persistArborescence(nodes, edges, nextSimAmt, true)
      setArborescenceVersion((v) => v + 1)
      pushToast(
        'success',
        `Scénario importé et sauvegardé (${nodes.length} acteurs, ${edges.length} liens)`,
      )
    },
    [
      latestArboRef,
      persistArborescence,
      pushToast,
      setArborescenceEdges,
      setArborescenceNodes,
      setArborescenceVersion,
      setInspectedItem,
      setScenarioParams,
      setSimulationAmountState,
    ],
  )

  const updateEdgeGeometry = useCallback(
    (
      edgeId: string,
      patch: {
        curveType?: EdgeCurveType
        sourceHandle?: string
        targetHandle?: string
      },
    ) => {
      const nextEdges = latestArboRef.current.edges.map((edge) =>
        edge.id === edgeId
          ? {
              ...edge,
              ...('curveType' in patch && patch.curveType
                ? { curveType: patch.curveType }
                : {}),
              ...('sourceHandle' in patch
                ? { sourceHandle: patch.sourceHandle }
                : {}),
              ...('targetHandle' in patch
                ? { targetHandle: patch.targetHandle }
                : {}),
            }
          : edge,
      )
      persistArborescence(
        latestArboRef.current.nodes,
        nextEdges,
        latestArboRef.current.simulationAmount,
        false,
      )
      setArborescenceVersion((v) => v + 1)
    },
    [latestArboRef, persistArborescence, setArborescenceVersion],
  )

  const updateNodeFiscalParts = useCallback(
    (nodeId: string, fiscalParts: number) => {
      const clamped = Math.min(20, Math.max(0.5, fiscalParts))
      const nextNodes = latestArboRef.current.nodes.map((node) =>
        node.id === nodeId ? { ...node, fiscalParts: clamped } : node,
      )
      persistArborescence(
        nextNodes,
        latestArboRef.current.edges,
        latestArboRef.current.simulationAmount,
        false,
      )
    },
    [latestArboRef, persistArborescence],
  )

  return {
    toggleActorRuleOverride,
    addActorRule,
    removeActorRule,
    importScenarioGraph,
    updateEdgeGeometry,
    updateNodeFiscalParts,
  }
}
