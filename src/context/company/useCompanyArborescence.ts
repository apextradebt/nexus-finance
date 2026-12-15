import { useState, useMemo, useCallback, useRef } from 'react'
import type {
  ArborescenceEdge,
  ArborescenceNode,
  CompanyEntity,
  CompanyToast,
} from '../../types/company'
import { companyApi, type ApiArborescenceState } from '../../services/companyApi'
import {
  buildSimulationInputFromArborescence,
  runSimulation,
  type ScenarioParams,
  type SimulationResult,
} from '../../engine'
import {
  buildDefaultArborescenceEdges,
  buildDefaultArborescenceNodes,
  getErrorMessage,
} from './companyDefaults'
import type { ArborescenceSnapshot } from './companyContextTypes'
import { useCompanyFiscalRules } from './useCompanyFiscalRules'
import { useArborescenceMutations } from './useArborescenceMutations'

interface UseCompanyArborescenceParams {
  entities: CompanyEntity[]
  pushToast: (type: CompanyToast['type'], message: string) => void
}

export function useCompanyArborescence({
  entities,
  pushToast,
}: UseCompanyArborescenceParams) {
  const {
    fiscalRules,
    customFiscalRules,
    hiddenDefaultFiscalRuleIds,
    saveFiscalRulesState,
    hydrateFiscalRulesFromApi,
  } = useCompanyFiscalRules(pushToast)

  const [simulationAmount, setSimulationAmountState] = useState<number>(100000)
  const [arborescenceNodes, setArborescenceNodes] = useState<ArborescenceNode[]>([])
  const [arborescenceEdges, setArborescenceEdges] = useState<ArborescenceEdge[]>([])
  const [arborescenceVersion, setArborescenceVersion] = useState(0)
  const [isSavingArborescence, setIsSavingArborescence] = useState(false)
  const [lastSavedArborescenceAt, setLastSavedArborescenceAt] = useState<string | null>(null)

  const [graphViewMode, setGraphViewMode] = useState<'edition' | 'simulation'>('edition')
  const [scenarioParams, setScenarioParams] = useState<ScenarioParams>({
    globalRevenue: 100000,
    defaultTaxOption: 'PFU',
  })
  const [inspectedItem, setInspectedItem] = useState<{
    kind: 'edge' | 'actor'
    id: string
  } | null>(null)

  const arboSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const arboLoadedFromServerRef = useRef(false)
  const latestArboRef = useRef<ArborescenceSnapshot>({
    nodes: arborescenceNodes,
    edges: arborescenceEdges,
    simulationAmount,
    scenarioParams,
  })

  const hydrateArborescenceFromApi = useCallback(
    (apiArbo: ApiArborescenceState | null, mappedEntities: CompanyEntity[]) => {
      if (!apiArbo) return
      const simAmt = apiArbo.simulationAmount ?? 100000
      const hasRemoteNodes = Array.isArray(apiArbo.nodes) && apiArbo.nodes.length > 0
      const resolvedNodes = hasRemoteNodes
        ? apiArbo.nodes
        : mappedEntities.length > 0
          ? buildDefaultArborescenceNodes(mappedEntities, simAmt)
          : []
      const resolvedEdges = hasRemoteNodes
        ? apiArbo.edges
        : mappedEntities.length > 0
          ? buildDefaultArborescenceEdges(mappedEntities)
          : []

      const nextScenario: ScenarioParams = {
        globalRevenue: apiArbo.scenarioParams?.globalRevenue ?? simAmt,
        defaultTaxOption: apiArbo.scenarioParams?.defaultTaxOption ?? 'PFU',
      }

      setSimulationAmountState(simAmt)
      setScenarioParams(nextScenario)
      setArborescenceNodes(resolvedNodes)
      setArborescenceEdges(resolvedEdges)
      setLastSavedArborescenceAt(apiArbo.updatedAt ?? null)
      latestArboRef.current = {
        nodes: resolvedNodes,
        edges: resolvedEdges,
        simulationAmount: simAmt,
        scenarioParams: nextScenario,
      }
      arboLoadedFromServerRef.current = true
      setArborescenceVersion((v) => v + 1)
    },
    [],
  )

  const syncArborescenceFromServer = useCallback(async () => {
    const latestArbo = await companyApi.fetchArborescence().catch(() => null)
    if (!latestArbo) return
    setArborescenceNodes(latestArbo.nodes)
    setArborescenceEdges(latestArbo.edges)
    latestArboRef.current = {
      nodes: latestArbo.nodes,
      edges: latestArbo.edges,
      simulationAmount:
        latestArbo.simulationAmount ?? latestArboRef.current.simulationAmount,
      scenarioParams:
        latestArbo.scenarioParams ?? latestArboRef.current.scenarioParams,
    }
    setScenarioParams(latestArboRef.current.scenarioParams)
    arboLoadedFromServerRef.current = true
    setArborescenceVersion((v) => v + 1)
  }, [])

  const flushArborescenceSave = useCallback(
    async (payload: ArborescenceSnapshot) => {
      if (!arboLoadedFromServerRef.current) {
        pushToast(
          'error',
          'Arborescence non chargée depuis Nextcloud : modification non enregistrée. Rechargez la page.',
        )
        return
      }
      setIsSavingArborescence(true)
      try {
        const saved = await companyApi.saveArborescence(payload)
        setLastSavedArborescenceAt(saved.updatedAt ?? new Date().toISOString())
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, "Échec de la sauvegarde de l'arborescence sur Nextcloud"),
        )
      } finally {
        setIsSavingArborescence(false)
      }
    },
    [pushToast],
  )

  const persistArborescence = useCallback(
    (
      nodes: ArborescenceNode[],
      edges: ArborescenceEdge[],
      simAmount?: number,
      immediate = false,
    ) => {
      const nextSim = simAmount ?? latestArboRef.current.simulationAmount
      setArborescenceNodes(nodes)
      setArborescenceEdges(edges)
      latestArboRef.current = {
        nodes,
        edges,
        simulationAmount: nextSim,
        scenarioParams: latestArboRef.current.scenarioParams,
      }

      if (arboSaveTimerRef.current) clearTimeout(arboSaveTimerRef.current)
      if (immediate) {
        void flushArborescenceSave(latestArboRef.current)
      } else {
        arboSaveTimerRef.current = setTimeout(() => {
          void flushArborescenceSave(latestArboRef.current)
        }, 650)
      }
    },
    [flushArborescenceSave],
  )

  const removeEntityFromArborescence = useCallback(
    (entityId: string) => {
      const nextNodes = latestArboRef.current.nodes.filter(
        (n) => n.id !== entityId && n.entityId !== entityId,
      )
      const nextEdges = latestArboRef.current.edges.filter(
        (e) => e.source !== entityId && e.target !== entityId,
      )
      persistArborescence(nextNodes, nextEdges, latestArboRef.current.simulationAmount, true)
      setArborescenceVersion((v) => v + 1)
    },
    [persistArborescence],
  )

  const updateScenarioParams = useCallback(
    (patch: Partial<ScenarioParams>) => {
      setScenarioParams((prev) => {
        const next: ScenarioParams = { ...prev, ...patch }
        const nextSimAmt = next.globalRevenue ?? latestArboRef.current.simulationAmount
        setSimulationAmountState(nextSimAmt)
        latestArboRef.current = {
          ...latestArboRef.current,
          simulationAmount: nextSimAmt,
          scenarioParams: next,
        }
        if (arboSaveTimerRef.current) clearTimeout(arboSaveTimerRef.current)
        arboSaveTimerRef.current = setTimeout(() => {
          void flushArborescenceSave(latestArboRef.current)
        }, 700)
        return next
      })
    },
    [flushArborescenceSave],
  )

  const simulationResult = useMemo<SimulationResult>(() => {
    const input = buildSimulationInputFromArborescence(
      arborescenceNodes,
      arborescenceEdges,
      entities,
      fiscalRules,
      scenarioParams,
    )
    return runSimulation(input)
  }, [arborescenceNodes, arborescenceEdges, entities, fiscalRules, scenarioParams])

  const toggleEdgeRuleOverride = useCallback(
    (edgeId: string, ruleId: string, enabled: boolean) => {
      const nextEdges = latestArboRef.current.edges.map((edge) =>
        edge.id === edgeId
          ? { ...edge, ruleOverrides: { ...(edge.ruleOverrides ?? {}), [ruleId]: enabled } }
          : edge,
      )
      persistArborescence(latestArboRef.current.nodes, nextEdges, latestArboRef.current.simulationAmount, false)
    },
    [persistArborescence],
  )

  const updateEdgeTaxOption = useCallback(
    (edgeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => {
      const nextEdges = latestArboRef.current.edges.map((edge) =>
        edge.id === edgeId ? { ...edge, taxOption } : edge,
      )
      persistArborescence(latestArboRef.current.nodes, nextEdges, latestArboRef.current.simulationAmount, false)
    },
    [persistArborescence],
  )

  const updateNodeTaxOption = useCallback(
    (nodeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => {
      const nextNodes = latestArboRef.current.nodes.map((node) =>
        node.id === nodeId ? { ...node, taxOption } : node,
      )
      persistArborescence(nextNodes, latestArboRef.current.edges, latestArboRef.current.simulationAmount, false)
    },
    [persistArborescence],
  )

  const upsertOwnershipEdge = useCallback(
    (ownerId: string, targetId: string, holdingPercent: number, holdingYears = 2) => {
      const clampedPct = Math.min(100, Math.max(0, holdingPercent))
      const clampedYears = Math.max(0, holdingYears)
      const currentEdges = latestArboRef.current.edges
      const existingIdx = currentEdges.findIndex(
        (e) =>
          e.edgeKind === 'ownership' &&
          ((e.source === ownerId && e.target === targetId) ||
            (e.source === targetId && e.target === ownerId)),
      )

      const nextEdges: ArborescenceEdge[] =
        existingIdx >= 0
          ? currentEdges.map((e, i) =>
              i === existingIdx
                ? {
                    ...e,
                    source: ownerId,
                    target: targetId,
                    holdingPercent: clampedPct,
                    holdingYears: clampedYears,
                    amount: `${clampedPct} %`,
                  }
                : e,
            )
          : [
              ...currentEdges,
              {
                id: `own-${Date.now()}`,
                source: ownerId,
                target: targetId,
                edgeKind: 'ownership',
                flowType: 'Détention',
                inputMode: 'FIXED',
                holdingPercent: clampedPct,
                holdingYears: clampedYears,
                amount: `${clampedPct} %`,
                color: '#94A3B8',
                lineStyle: 'dashed',
                curveType: 'default',
                animated: false,
              },
            ]

      persistArborescence(latestArboRef.current.nodes, nextEdges, latestArboRef.current.simulationAmount, false)
      setArborescenceVersion((v) => v + 1)
    },
    [persistArborescence],
  )

  const setSimulationAmount = useCallback(
    (amt: number) => {
      setSimulationAmountState(amt)
      const updatedNodes = latestArboRef.current.nodes.map((n) =>
        n.id === 'client-input' ? { ...n, amount: amt } : n,
      )
      persistArborescence(updatedNodes, latestArboRef.current.edges, amt, false)
    },
    [persistArborescence],
  )

  const resetArborescence = useCallback(async () => {
    const defaultNodes = buildDefaultArborescenceNodes(entities, simulationAmount)
    const defaultEdges = buildDefaultArborescenceEdges(entities)
    persistArborescence(defaultNodes, defaultEdges, simulationAmount, true)
    setArborescenceVersion((v) => v + 1)
    pushToast('info', 'Arborescence réinitialisée et sauvegardée sur Nextcloud')
  }, [entities, persistArborescence, pushToast, simulationAmount])

  const mutations = useArborescenceMutations({
    latestArboRef,
    setArborescenceNodes,
    setArborescenceEdges,
    setScenarioParams,
    setSimulationAmountState,
    setArborescenceVersion,
    setInspectedItem,
    persistArborescence,
    pushToast,
  })

  return {
    simulationAmount,
    setSimulationAmount,
    arborescenceNodes,
    arborescenceEdges,
    arborescenceVersion,
    isSavingArborescence,
    lastSavedArborescenceAt,
    persistArborescence,
    resetArborescence,
    graphViewMode,
    setGraphViewMode,
    scenarioParams,
    updateScenarioParams,
    simulationResult,
    inspectedItem,
    setInspectedItem,
    toggleEdgeRuleOverride,
    updateEdgeTaxOption,
    updateNodeTaxOption,
    upsertOwnershipEdge,
    ...mutations,
    fiscalRules,
    customFiscalRules,
    hiddenDefaultFiscalRuleIds,
    saveFiscalRulesState,
    hydrateArborescenceFromApi,
    hydrateFiscalRulesFromApi,
    syncArborescenceFromServer,
    removeEntityFromArborescence,
  }
}
