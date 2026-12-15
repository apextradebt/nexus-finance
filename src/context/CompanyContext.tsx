import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react'
import { getUtilisateur } from '../services/session'
import type {
  UserRole,
  CompanyEntity,
  RevolutTransaction,
  CompanyRule,
  CompanyDocument,
  CompanyToast,
} from '../types/company'
import { CompanyService, CASHFLOW_HISTORY } from '../services/companyService'
import { companyApi } from '../services/companyApi'
import { getErrorMessage, mapApiCompanyToEntity } from './company/companyDefaults'
import type {
  CompanyContextType,
  CreateEntityOptions,
} from './company/companyContextTypes'
import { useCompanyArborescence } from './company/useCompanyArborescence'
import { useCompanyOperations } from './company/useCompanyOperations'

export type { CreateEntityOptions }

const CompanyContext = createContext<CompanyContextType | undefined>(undefined)

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [userRole, setUserRole] = useState<UserRole>('GERANT')
  const [activeTab, setActiveTab] = useState<'général' | 'files' | 'rules'>('général')

  const [entities, setEntities] = useState<CompanyEntity[]>([])
  const [activeEntityId, setActiveEntityIdState] = useState<string>(() =>
    CompanyService.getActiveEntityId(),
  )
  const [transactions, setTransactions] = useState<RevolutTransaction[]>([])
  const [rules, setRules] = useState<CompanyRule[]>([])
  const [documentsByEntity, setDocumentsByEntity] = useState<
    Record<string, CompanyDocument[]>
  >({})

  const [cashflowTimeframe, setCashflowTimeframe] = useState<'3M' | '6M' | '1A'>('3M')
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(true)
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isLoadingArborescence, setIsLoadingArborescence] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<CompanyToast[]>([])

  const [isNewEntityModalOpen, setIsNewEntityModalOpen] = useState(false)
  const [isNewRuleModalOpen, setIsNewRuleModalOpen] = useState(false)

  const pushToast = useCallback((type: CompanyToast['type'], message: string) => {
    const id = `ctoast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { id, type, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const arbo = useCompanyArborescence({ entities, pushToast })

  useEffect(() => {
    if (entities.length > 0) {
      CompanyService.saveEntities(entities)
    }
  }, [entities])

  useEffect(() => {
    if (activeEntityId) {
      CompanyService.saveActiveEntityId(activeEntityId)
    }
  }, [activeEntityId])

  const refreshCompanies = useCallback(async () => {
    setIsLoadingCompanies(true)
    setIsLoadingArborescence(true)
    setApiError(null)

    try {
      const currentUser = getUtilisateur()
      const isAdmin = Boolean(currentUser?.admin)

      const [apiCompanies, apiArbo, apiFiscalRules] = await Promise.all([
        companyApi.fetchCompanies(),
        isAdmin ? companyApi.fetchArborescence() : Promise.resolve(null),
        companyApi.fetchFiscalRules().catch(() => null),
      ])

      arbo.hydrateFiscalRulesFromApi(apiFiscalRules)

      const allMappedEntities = apiCompanies.map(mapApiCompanyToEntity)
      const allowedSet = !isAdmin
        ? new Set((currentUser?.entreprises ?? []).map((x) => x.toLowerCase()))
        : null
      const mappedEntities = allowedSet
        ? allMappedEntities.filter(
            (e) =>
              allowedSet.has(e.id.toLowerCase()) ||
              allowedSet.has(e.name.toLowerCase()),
          )
        : allMappedEntities

      const allowedIds = new Set(mappedEntities.map((e) => e.id))
      const allRules = apiCompanies
        .filter((c) => allowedIds.has(c.id))
        .flatMap((c) => c.rules ?? [])
      const allTxs = apiCompanies
        .filter((c) => allowedIds.has(c.id))
        .flatMap((c) => c.transactions ?? [])

      setEntities(mappedEntities)
      setRules(allRules)
      setTransactions(allTxs)
      setActiveEntityIdState((curr) =>
        mappedEntities.some((e) => e.id === curr)
          ? curr
          : (mappedEntities.find((e) => e.id === 'ent-sas-info') ??
              mappedEntities[0])?.id ?? '',
      )

      arbo.hydrateArborescenceFromApi(apiArbo, mappedEntities)
    } catch (err) {
      const cachedEntities = CompanyService.getEntities()
      if (cachedEntities.length > 0) {
        setEntities(cachedEntities)
        setRules(CompanyService.getRules())
        setTransactions(CompanyService.getTransactions())
        setActiveEntityIdState((curr) =>
          cachedEntities.some((e) => e.id === curr) ? curr : cachedEntities[0].id,
        )
      }
      const msg = getErrorMessage(
        err,
        'Impossible de synchroniser les entreprises avec Nextcloud',
      )
      setApiError(msg)
      pushToast('error', msg)
    } finally {
      setIsLoadingCompanies(false)
      setIsLoadingArborescence(false)
    }
  }, [arbo.hydrateArborescenceFromApi, arbo.hydrateFiscalRulesFromApi, pushToast])

  useEffect(() => {
    void refreshCompanies()
  }, [refreshCompanies])

  const hasAccess = userRole === 'ADMIN' || userRole === 'GERANT'

  const activeEntity = useMemo(
    () => entities.find((e) => e.id === activeEntityId) || entities[0] || null,
    [entities, activeEntityId],
  )

  const ops = useCompanyOperations({
    entities,
    setEntities,
    activeEntity,
    activeEntityId,
    setActiveEntityIdState,
    rules,
    setRules,
    documentsByEntity,
    setDocumentsByEntity,
    setIsLoadingFiles,
    apiError,
    pushToast,
    syncArborescenceFromServer: arbo.syncArborescenceFromServer,
    removeEntityFromArborescence: arbo.removeEntityFromArborescence,
  })

  useEffect(() => {
    if (!isLoadingCompanies && activeEntity?.id && !apiError) {
      void ops.refreshFiles()
    }
  }, [activeEntity?.id, isLoadingCompanies, apiError, ops.refreshFiles])

  const activeEntityTransactions = useMemo(
    () => (activeEntity ? transactions.filter((t) => t.entityId === activeEntity.id) : []),
    [transactions, activeEntity],
  )

  const activeEntityRules = useMemo(
    () => (activeEntity ? rules.filter((r) => r.entityId === activeEntity.id) : []),
    [rules, activeEntity],
  )

  const documents = useMemo(
    () => Object.values(documentsByEntity).flat(),
    [documentsByEntity],
  )

  const activeEntityDocuments = useMemo(
    () => (activeEntity ? documentsByEntity[activeEntity.id] ?? [] : []),
    [documentsByEntity, activeEntity],
  )

  const cashflowPoints = useMemo(
    () => CASHFLOW_HISTORY[cashflowTimeframe] || CASHFLOW_HISTORY['3M'],
    [cashflowTimeframe],
  )

  const setActiveEntityId = useCallback((id: string) => {
    setActiveEntityIdState(id)
  }, [])

  const contextValue = useMemo<CompanyContextType>(
    () => ({
      userRole,
      setUserRole,
      hasAccess,
      activeTab,
      setActiveTab,
      entities,
      activeEntity,
      setActiveEntityId,
      createEntity: ops.createEntity,
      deleteEntity: ops.deleteEntity,
      refreshCompanies,
      transactions,
      activeEntityTransactions,
      rules,
      activeEntityRules,
      addRule: ops.addRule,
      toggleRule: ops.toggleRule,
      deleteRule: ops.deleteRule,
      documents,
      activeEntityDocuments,
      uploadFiles: ops.uploadFiles,
      uploadDocument: ops.uploadDocument,
      downloadDocument: ops.downloadDocument,
      deleteDocument: ops.deleteDocument,
      updateDocumentMeta: ops.updateDocumentMeta,
      refreshFiles: ops.refreshFiles,
      cashflowTimeframe,
      setCashflowTimeframe,
      cashflowPoints,
      simulationAmount: arbo.simulationAmount,
      setSimulationAmount: arbo.setSimulationAmount,
      arborescenceNodes: arbo.arborescenceNodes,
      arborescenceEdges: arbo.arborescenceEdges,
      arborescenceVersion: arbo.arborescenceVersion,
      isSavingArborescence: arbo.isSavingArborescence,
      lastSavedArborescenceAt: arbo.lastSavedArborescenceAt,
      persistArborescence: arbo.persistArborescence,
      resetArborescence: arbo.resetArborescence,
      graphViewMode: arbo.graphViewMode,
      setGraphViewMode: arbo.setGraphViewMode,
      scenarioParams: arbo.scenarioParams,
      updateScenarioParams: arbo.updateScenarioParams,
      simulationResult: arbo.simulationResult,
      inspectedItem: arbo.inspectedItem,
      setInspectedItem: arbo.setInspectedItem,
      toggleEdgeRuleOverride: arbo.toggleEdgeRuleOverride,
      updateEdgeTaxOption: arbo.updateEdgeTaxOption,
      updateNodeTaxOption: arbo.updateNodeTaxOption,
      updateNodeFiscalParts: arbo.updateNodeFiscalParts,
      upsertOwnershipEdge: arbo.upsertOwnershipEdge,
      toggleActorRuleOverride: arbo.toggleActorRuleOverride,
      addActorRule: arbo.addActorRule,
      removeActorRule: arbo.removeActorRule,
      importScenarioGraph: arbo.importScenarioGraph,
      updateEdgeGeometry: arbo.updateEdgeGeometry,
      fiscalRules: arbo.fiscalRules,
      customFiscalRules: arbo.customFiscalRules,
      hiddenDefaultFiscalRuleIds: arbo.hiddenDefaultFiscalRuleIds,
      saveFiscalRulesState: arbo.saveFiscalRulesState,
      isLoadingCompanies,
      isLoadingFiles,
      isLoadingArborescence,
      apiError,
      toasts,
      pushToast,
      dismissToast,
      isNewEntityModalOpen,
      setIsNewEntityModalOpen,
      isNewRuleModalOpen,
      setIsNewRuleModalOpen,
    }),
    [
      userRole,
      hasAccess,
      activeTab,
      entities,
      activeEntity,
      setActiveEntityId,
      ops,
      refreshCompanies,
      transactions,
      activeEntityTransactions,
      rules,
      activeEntityRules,
      documents,
      activeEntityDocuments,
      cashflowTimeframe,
      cashflowPoints,
      arbo,
      isLoadingCompanies,
      isLoadingFiles,
      isLoadingArborescence,
      apiError,
      toasts,
      pushToast,
      dismissToast,
      isNewEntityModalOpen,
      isNewRuleModalOpen,
    ],
  )

  return (
    <CompanyContext.Provider value={contextValue}>
      {children}
    </CompanyContext.Provider>
  )
}

export const useCompany = () => {
  const context = useContext(CompanyContext)
  if (!context) {
    throw new Error('useCompany must be used within a CompanyProvider')
  }
  return context
}
