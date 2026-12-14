import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react'
import { getUtilisateur } from '../services/session'
import type {
  UserRole,
  CompanyEntity,
  EntityType,
  TaxRegime,
  RevolutTransaction,
  CompanyRule,
  CompanyDocument,
  CashflowPoint,
  ArborescenceNode,
  ArborescenceEdge,
  CompanyToast,
} from '../types/company'
import {
  CompanyService,
  CASHFLOW_HISTORY,
} from '../services/companyService'
import {
  companyApi,
  CompanyApiError,
  type ApiCompany,
  type CreateCompanyRulePayload,
} from '../services/companyApi'
import {
  buildSimulationInputFromArborescence,
  runSimulation,
  validateRuleAgainstPublicodes,
  type ScenarioParams,
  type SimulationResult,
} from '../engine'
import {
  DEFAULT_FISCAL_RULES,
  loadCustomFiscalRules,
  loadHiddenDefaultRuleIds,
  saveCustomFiscalRules as saveLocalCustomFiscalRules,
  saveHiddenDefaultRuleIds as saveLocalHiddenDefaultRuleIds,
  type FiscalRuleItem,
} from '../data/fiscalRulesCatalog'

/** Options d'une création de société à partir d'un modèle (holding mère-fille, SCI…). */
export interface CreateEntityOptions {
  parentEntityId?: string
  taxRate?: number
  rules?: CreateCompanyRulePayload[]
}

function buildDefaultArborescenceNodes(
  entities: CompanyEntity[],
  simulationAmount: number
): ArborescenceNode[] {
  const holding = entities.find((e) => e.type === 'Holding') || entities[0]
  const sasInfo = entities.find((e) => e.id === 'ent-sas-info') || entities[1]
  const sasHorlo =
    entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2]
  const sci = entities.find((e) => e.type === 'SCI') || entities[3]

  const nodes: ArborescenceNode[] = [
    {
      id: 'client-input',
      position: { x: 40, y: 40 },
      label: "Flux d'entrée client",
      category: 'client',
      badge: 'Entrée',
      amount: simulationAmount,
      subtitle: 'Simulation mensuelle',
    },
    {
      id: holding?.id || 'ent-holding',
      entityId: holding?.id,
      position: { x: 340, y: 30 },
      label: holding?.name || 'Holding Nexus',
      category: 'holding',
      badge: 'Mère',
      amount: holding?.revolutBalance ?? 0,
      subtitle: 'IS : 1.25% (Mère-Fille)',
    },
    {
      id: 'dirigeant',
      position: { x: 660, y: 40 },
      label: 'Marc Delattre',
      category: 'person',
      badge: 'Dirigeant',
      subtitle: 'Dirigeant Associé',
      tag: 'Dividendes + Salaire',
    },
  ]

  if (sasInfo) {
    nodes.push({
      id: sasInfo.id,
      entityId: sasInfo.id,
      position: { x: 60, y: 300 },
      label: sasInfo.name,
      category: 'company',
      badge: sasInfo.type,
      amount: sasInfo.revolutBalance,
      subtitle: 'IS Standard : 25%',
      tag: 'Prestations IT',
    })
  }
  if (sasHorlo) {
    nodes.push({
      id: sasHorlo.id,
      entityId: sasHorlo.id,
      position: { x: 350, y: 300 },
      label: sasHorlo.name,
      category: 'company',
      badge: sasHorlo.type,
      amount: sasHorlo.revolutBalance,
      subtitle: 'IS Standard : 25%',
      tag: 'Horlogerie',
    })
  }
  if (sci) {
    nodes.push({
      id: sci.id,
      entityId: sci.id,
      position: { x: 640, y: 300 },
      label: sci.name,
      category: 'asset',
      badge: sci.type,
      amount: sci.revolutBalance,
      subtitle: "Immobilier d'exploitation",
      tag: 'Patrimoine',
    })
  }

  return nodes
}

function buildDefaultArborescenceEdges(
  entities: CompanyEntity[]
): ArborescenceEdge[] {
  const holdingId =
    (entities.find((e) => e.type === 'Holding') || entities[0])?.id ||
    'ent-holding'
  const sasInfoId =
    (entities.find((e) => e.id === 'ent-sas-info') || entities[1])?.id ||
    'ent-sas-info'
  const sasHorloId =
    (entities.find((e) => e.id === 'ent-sas-horlogerie') || entities[2])?.id ||
    'ent-sas-horlogerie'
  const sciId =
    (entities.find((e) => e.type === 'SCI') || entities[3])?.id || 'ent-sci'

  return [
    {
      id: 'e-sasinfo-holding',
      source: sasInfoId,
      target: holdingId,
      sourceHandle: 'top',
      targetHandle: 'bottom',
      flowType: 'Dividendes 95% exo',
      color: '#6366F1',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-sashorlo-holding',
      source: sasHorloId,
      target: holdingId,
      sourceHandle: 'top',
      targetHandle: 'bottom',
      flowType: 'Remontée dividendes',
      color: '#6366F1',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-holding-sci',
      source: holdingId,
      target: sciId,
      sourceHandle: 'bottom',
      targetHandle: 'top',
      flowType: 'Réinvestissement',
      color: '#10B981',
      lineStyle: 'dashed',
      curveType: 'default',
      animated: true,
    },
    {
      id: 'e-holding-dirigeant',
      source: holdingId,
      target: 'dirigeant',
      sourceHandle: 'right',
      targetHandle: 'left',
      flowType: 'Rémunération',
      color: '#8B5CF6',
      lineStyle: 'dotted',
      curveType: 'default',
      animated: true,
    },
  ]
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof CompanyApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

function mapApiCompanyToEntity(api: ApiCompany): CompanyEntity {
  return {
    id: api.id,
    name: api.name,
    type: api.type,
    manager: api.manager,
    capital: api.capital,
    taxRegime: api.taxRegime,
    revolutIban: api.revolutIban,
    revolutBalance: api.revolutBalance,
    taxRate: api.taxRate,
    parentEntityId: api.parentEntityId,
    description: api.description,
    folderPath: api.folderPath,
  }
}

interface CompanyContextType {
  // RBAC
  userRole: UserRole
  setUserRole: (role: UserRole) => void
  hasAccess: boolean

  // Navigation tab inside Company screen
  activeTab: 'général' | 'files' | 'rules'
  setActiveTab: (tab: 'général' | 'files' | 'rules') => void

  // Entities
  entities: CompanyEntity[]
  activeEntity: CompanyEntity | null
  setActiveEntityId: (id: string) => void
  createEntity: (
    name: string,
    type: EntityType,
    manager: string,
    capital: number,
    taxRegime: TaxRegime,
    revolutIban: string,
    customBalance?: number,
    customDescription?: string,
    options?: CreateEntityOptions
  ) => Promise<CompanyEntity | null>
  deleteEntity: (entityId: string) => Promise<void>
  refreshCompanies: () => Promise<void>

  // Transactions (Revolut Business)
  transactions: RevolutTransaction[]
  activeEntityTransactions: RevolutTransaction[]

  // Rules
  rules: CompanyRule[]
  activeEntityRules: CompanyRule[]
  addRule: (
    title: string,
    category: 'legal' | 'custom',
    type: string,
    value: string,
    description?: string
  ) => Promise<CompanyRule | null>
  toggleRule: (ruleId: string) => Promise<void>
  deleteRule: (ruleId: string) => Promise<void>

  // Documents (Nextcloud WebDAV)
  documents: CompanyDocument[]
  activeEntityDocuments: CompanyDocument[]
  uploadFiles: (
    files: FileList | File[],
    onProgress?: (percent: number) => void
  ) => Promise<CompanyDocument[]>
  uploadDocument: (file: File) => Promise<CompanyDocument | null>
  downloadDocument: (filename: string) => Promise<void>
  deleteDocument: (filenameOrId: string) => Promise<void>
  updateDocumentMeta: (
    filename: string,
    meta: Partial<
      Pick<CompanyDocument, 'category' | 'amountTTC' | 'revolutMatched'>
    >
  ) => Promise<void>
  refreshFiles: () => Promise<void>

  // Cashflow
  cashflowTimeframe: '3M' | '6M' | '1A'
  setCashflowTimeframe: (tf: '3M' | '6M' | '1A') => void
  cashflowPoints: CashflowPoint[]

  // Arborescence & Simulation (Persisted on Nextcloud)
  simulationAmount: number
  setSimulationAmount: (amt: number) => void
  arborescenceNodes: ArborescenceNode[]
  arborescenceEdges: ArborescenceEdge[]
  arborescenceVersion: number
  isSavingArborescence: boolean
  lastSavedArborescenceAt: string | null
  persistArborescence: (
    nodes: ArborescenceNode[],
    edges: ArborescenceEdge[],
    simAmount?: number,
    immediate?: boolean
  ) => void
  resetArborescence: () => Promise<void>

  // Nouveau moteur de simulation & règles exécutables (Nextcloud)
  graphViewMode: 'edition' | 'simulation'
  setGraphViewMode: (mode: 'edition' | 'simulation') => void
  scenarioParams: ScenarioParams
  updateScenarioParams: (patch: Partial<ScenarioParams>) => void
  simulationResult: SimulationResult
  inspectedItem: { kind: 'edge' | 'actor'; id: string } | null
  setInspectedItem: (item: { kind: 'edge' | 'actor'; id: string } | null) => void
  toggleEdgeRuleOverride: (edgeId: string, ruleId: string, enabled: boolean) => void
  fiscalRules: FiscalRuleItem[]
  customFiscalRules: FiscalRuleItem[]
  hiddenDefaultFiscalRuleIds: string[]
  saveFiscalRulesState: (
    nextCustom: FiscalRuleItem[],
    nextHidden?: string[]
  ) => Promise<void>

  // Loading & Feedback states
  isLoadingCompanies: boolean
  isLoadingFiles: boolean
  isLoadingArborescence: boolean
  apiError: string | null
  toasts: CompanyToast[]
  pushToast: (type: CompanyToast['type'], message: string) => void
  dismissToast: (id: string) => void

  // Modals
  isNewEntityModalOpen: boolean
  setIsNewEntityModalOpen: (open: boolean) => void
  isNewRuleModalOpen: boolean
  setIsNewRuleModalOpen: (open: boolean) => void
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined)

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [userRole, setUserRole] = useState<UserRole>('GERANT')
  const [activeTab, setActiveTab] = useState<'général' | 'files' | 'rules'>(
    'général'
  )

  // Initialisation API-first : aucune donnée mockée au démarrage,
  // les valeurs réelles sont chargées depuis l'API Nextcloud dès l'ouverture.
  const [entities, setEntities] = useState<CompanyEntity[]>([])
  const [activeEntityId, setActiveEntityIdState] = useState<string>(() =>
    CompanyService.getActiveEntityId()
  )
  const [transactions, setTransactions] = useState<RevolutTransaction[]>([])
  const [rules, setRules] = useState<CompanyRule[]>([])
  const [documentsByEntity, setDocumentsByEntity] = useState<
    Record<string, CompanyDocument[]>
  >({})

  const [cashflowTimeframe, setCashflowTimeframe] = useState<
    '3M' | '6M' | '1A'
  >('3M')
  const [simulationAmount, setSimulationAmountState] = useState<number>(100000)

  const [arborescenceNodes, setArborescenceNodes] = useState<ArborescenceNode[]>([])
  const [arborescenceEdges, setArborescenceEdges] = useState<ArborescenceEdge[]>([])
  const [arborescenceVersion, setArborescenceVersion] = useState(0)
  const [isSavingArborescence, setIsSavingArborescence] = useState(false)
  const [lastSavedArborescenceAt, setLastSavedArborescenceAt] = useState<
    string | null
  >(null)

  const [isLoadingCompanies, setIsLoadingCompanies] = useState(true)
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [isLoadingArborescence, setIsLoadingArborescence] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<CompanyToast[]>([])

  const [isNewEntityModalOpen, setIsNewEntityModalOpen] = useState(false)
  const [isNewRuleModalOpen, setIsNewRuleModalOpen] = useState(false)

  const [graphViewMode, setGraphViewMode] = useState<'edition' | 'simulation'>('edition')
  const [scenarioParams, setScenarioParams] = useState<ScenarioParams>({
    globalRevenue: 100000,
    defaultTaxOption: 'PFU',
  })
  const [inspectedItem, setInspectedItem] = useState<{
    kind: 'edge' | 'actor'
    id: string
  } | null>(null)

  const [customFiscalRules, setCustomFiscalRules] = useState<FiscalRuleItem[]>(
    () => loadCustomFiscalRules()
  )
  const [hiddenDefaultFiscalRuleIds, setHiddenDefaultFiscalRuleIds] = useState<string[]>(
    () => loadHiddenDefaultRuleIds()
  )

  const arboSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Vrai seulement une fois l'arborescence lue sur Nextcloud : avant, l'écran montre
  // le schéma d'exemple, qui ne doit jamais écraser la version enregistrée.
  const arboLoadedFromServerRef = useRef(false)
  const latestArboRef = useRef<{
    nodes: ArborescenceNode[]
    edges: ArborescenceEdge[]
    simulationAmount: number
    scenarioParams: ScenarioParams
  }>({
    nodes: arborescenceNodes,
    edges: arborescenceEdges,
    simulationAmount,
    scenarioParams,
  })

  const pushToast = useCallback(
    (type: CompanyToast['type'], message: string) => {
      const id = `ctoast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { id, type, message }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4000)
    },
    []
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Keep localStorage cache in sync as offline fallback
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

      if (apiFiscalRules) {
        const remoteCustom = apiFiscalRules.customRules ?? []
        const remoteHidden = apiFiscalRules.hiddenDefaultIds ?? []
        const localCustom = loadCustomFiscalRules()
        const localHidden = loadHiddenDefaultRuleIds()

        // Migration transparente du localStorage vers Nextcloud si Nextcloud est encore vide
        if (
          remoteCustom.length === 0 &&
          remoteHidden.length === 0 &&
          (localCustom.length > 0 || localHidden.length > 0)
        ) {
          setCustomFiscalRules(localCustom)
          setHiddenDefaultFiscalRuleIds(localHidden)
          void companyApi
            .saveFiscalRules({
              customRules: localCustom,
              hiddenDefaultIds: localHidden,
            })
            .catch(() => {})
        } else {
          setCustomFiscalRules(remoteCustom)
          setHiddenDefaultFiscalRuleIds(remoteHidden)
          saveLocalCustomFiscalRules(remoteCustom)
          saveLocalHiddenDefaultRuleIds(remoteHidden)
        }
      }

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
            mappedEntities[0])?.id ?? ''
      )

      if (apiArbo) {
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
          globalRevenue:
            apiArbo.scenarioParams?.globalRevenue ?? simAmt,
          defaultTaxOption:
            apiArbo.scenarioParams?.defaultTaxOption ?? 'PFU',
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
      }
    } catch (err) {
      // Repli sur le cache localStorage uniquement si l'API est injoignable
      const cachedEntities = CompanyService.getEntities()
      if (cachedEntities.length > 0) {
        setEntities(cachedEntities)
        setRules(CompanyService.getRules())
        setTransactions(CompanyService.getTransactions())
        setActiveEntityIdState((curr) =>
          cachedEntities.some((e) => e.id === curr) ? curr : cachedEntities[0].id
        )
      }
      const msg = getErrorMessage(
        err,
        'Impossible de synchroniser les entreprises avec Nextcloud'
      )
      setApiError(msg)
      pushToast('error', msg)
    } finally {
      setIsLoadingCompanies(false)
      setIsLoadingArborescence(false)
    }
  }, [pushToast])

  useEffect(() => {
    void refreshCompanies()
  }, [refreshCompanies])

  const hasAccess = userRole === 'ADMIN' || userRole === 'GERANT'

  const activeEntity = useMemo(
    () =>
      entities.find((e) => e.id === activeEntityId) ||
      entities[0] ||
      null,
    [entities, activeEntityId]
  )

  const refreshFiles = useCallback(async () => {
    if (!activeEntity?.id) return
    setIsLoadingFiles(true)
    try {
      const files = await companyApi.fetchCompanyFiles(activeEntity.id)
      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: files,
      }))
    } catch (err) {
      // Only toast when user is actively on the files tab or API was reachable
      if (!apiError) {
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de charger les documents Nextcloud')
        )
      }
    } finally {
      setIsLoadingFiles(false)
    }
  }, [activeEntity?.id, apiError, pushToast])

  useEffect(() => {
    if (!isLoadingCompanies && activeEntity?.id && !apiError) {
      void refreshFiles()
    }
  }, [activeEntity?.id, isLoadingCompanies, apiError, refreshFiles])

  const activeEntityTransactions = useMemo(
    () => (activeEntity ? transactions.filter((t) => t.entityId === activeEntity.id) : []),
    [transactions, activeEntity]
  )

  const activeEntityRules = useMemo(
    () => (activeEntity ? rules.filter((r) => r.entityId === activeEntity.id) : []),
    [rules, activeEntity]
  )

  const documents = useMemo(
    () => Object.values(documentsByEntity).flat(),
    [documentsByEntity]
  )

  const activeEntityDocuments = useMemo(
    () => (activeEntity ? documentsByEntity[activeEntity.id] ?? [] : []),
    [documentsByEntity, activeEntity]
  )

  const cashflowPoints = useMemo(
    () => CASHFLOW_HISTORY[cashflowTimeframe] || CASHFLOW_HISTORY['3M'],
    [cashflowTimeframe]
  )

  const setActiveEntityId = useCallback((id: string) => {
    setActiveEntityIdState(id)
  }, [])

  const flushArborescenceSave = useCallback(
    async (payload: {
      nodes: ArborescenceNode[]
      edges: ArborescenceEdge[]
      simulationAmount: number
      scenarioParams: ScenarioParams
    }) => {
      if (!arboLoadedFromServerRef.current) {
        pushToast(
          'error',
          "Arborescence non chargée depuis Nextcloud : modification non enregistrée. Rechargez la page."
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
          getErrorMessage(
            err,
            "Échec de la sauvegarde de l'arborescence sur Nextcloud"
          )
        )
      } finally {
        setIsSavingArborescence(false)
      }
    },
    [pushToast]
  )

  const persistArborescence = useCallback(
    (
      nodes: ArborescenceNode[],
      edges: ArborescenceEdge[],
      simAmount?: number,
      immediate = false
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

      if (arboSaveTimerRef.current) {
        clearTimeout(arboSaveTimerRef.current)
      }

      if (immediate) {
        void flushArborescenceSave(latestArboRef.current)
      } else {
        arboSaveTimerRef.current = setTimeout(() => {
          void flushArborescenceSave(latestArboRef.current)
        }, 650)
      }
    },
    [flushArborescenceSave]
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
    [flushArborescenceSave]
  )

  const saveFiscalRulesState = useCallback(
    async (nextCustom: FiscalRuleItem[], nextHidden?: string[]) => {
      const resolvedHidden = nextHidden ?? hiddenDefaultFiscalRuleIds
      setCustomFiscalRules(nextCustom)
      setHiddenDefaultFiscalRuleIds(resolvedHidden)
      saveLocalCustomFiscalRules(nextCustom)
      saveLocalHiddenDefaultRuleIds(resolvedHidden)
      try {
        await companyApi.saveFiscalRules({
          customRules: nextCustom,
          hiddenDefaultIds: resolvedHidden,
        })
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, 'Sauvegarde Nextcloud des règles fiscales indisponible (conservé en local)')
        )
      }
    },
    [hiddenDefaultFiscalRuleIds, pushToast]
  )

  const fiscalRules = useMemo<FiscalRuleItem[]>(() => {
    const hiddenSet = new Set(hiddenDefaultFiscalRuleIds)
    const defaults = DEFAULT_FISCAL_RULES.filter((r) => !hiddenSet.has(r.id))
    const merged = [...customFiscalRules, ...defaults]
    return merged.map((rule) =>
      rule.executable && !rule.validationStatus
        ? { ...rule, validationStatus: validateRuleAgainstPublicodes(rule) }
        : rule
    )
  }, [customFiscalRules, hiddenDefaultFiscalRuleIds])

  const simulationResult = useMemo<SimulationResult>(() => {
    const input = buildSimulationInputFromArborescence(
      arborescenceNodes,
      arborescenceEdges,
      entities,
      fiscalRules,
      scenarioParams
    )
    return runSimulation(input)
  }, [arborescenceNodes, arborescenceEdges, entities, fiscalRules, scenarioParams])

  const toggleEdgeRuleOverride = useCallback(
    (edgeId: string, ruleId: string, enabled: boolean) => {
      const nextEdges = latestArboRef.current.edges.map((edge) => {
        if (edge.id !== edgeId) return edge
        const nextOverrides = { ...(edge.ruleOverrides ?? {}), [ruleId]: enabled }
        return { ...edge, ruleOverrides: nextOverrides }
      })
      persistArborescence(
        latestArboRef.current.nodes,
        nextEdges,
        latestArboRef.current.simulationAmount,
        false
      )
    },
    [persistArborescence]
  )

  const setSimulationAmount = useCallback(
    (amt: number) => {
      setSimulationAmountState(amt)
      const updatedNodes = latestArboRef.current.nodes.map((n) =>
        n.id === 'client-input' ? { ...n, amount: amt } : n
      )
      persistArborescence(updatedNodes, latestArboRef.current.edges, amt, false)
    },
    [persistArborescence]
  )

  const resetArborescence = useCallback(async () => {
    const defaultNodes = buildDefaultArborescenceNodes(
      entities,
      simulationAmount
    )
    const defaultEdges = buildDefaultArborescenceEdges(entities)
    persistArborescence(defaultNodes, defaultEdges, simulationAmount, true)
    setArborescenceVersion((v) => v + 1)
    pushToast('info', 'Arborescence réinitialisée et sauvegardée sur Nextcloud')
  }, [entities, persistArborescence, pushToast, simulationAmount])

  const createEntity = useCallback(
    async (
      name: string,
      type: EntityType,
      manager: string,
      capital: number,
      taxRegime: TaxRegime,
      revolutIban: string,
      customBalance?: number,
      customDescription?: string,
      options?: CreateEntityOptions
    ): Promise<CompanyEntity | null> => {
      try {
        const created = await companyApi.createCompany({
          name,
          type,
          manager,
          capital,
          taxRegime,
          revolutIban: revolutIban || undefined,
          revolutBalance: customBalance,
          description: customDescription,
          parentEntityId: options?.parentEntityId || undefined,
          taxRate: options?.taxRate,
        })

        const mapped = mapApiCompanyToEntity(created)
        setEntities((prev) => [...prev, mapped])
        setActiveEntityIdState(mapped.id)

        // Règles du modèle choisi : ajoutées une par une (le serveur réécrit le fichier de métadonnées à chaque appel)
        const reglesCreees: CompanyRule[] = []
        for (const regle of options?.rules ?? []) {
          try {
            reglesCreees.push(
              await companyApi.addRule(mapped.id, { ...regle, active: true })
            )
          } catch (err) {
            pushToast(
              'error',
              getErrorMessage(err, `Règle « ${regle.title} » non enregistrée`)
            )
          }
        }
        if (reglesCreees.length) setRules((prev) => [...reglesCreees, ...prev])

        // Synchroniser également les blocs d'arborescence depuis le serveur
        const latestArbo = await companyApi
          .fetchArborescence()
          .catch(() => null)
        if (latestArbo) {
          setArborescenceNodes(latestArbo.nodes)
          setArborescenceEdges(latestArbo.edges)
          latestArboRef.current = {
            nodes: latestArbo.nodes,
            edges: latestArbo.edges,
            simulationAmount:
              latestArbo.simulationAmount ??
              latestArboRef.current.simulationAmount,
            scenarioParams:
              latestArbo.scenarioParams ?? latestArboRef.current.scenarioParams,
          }
          setScenarioParams(latestArboRef.current.scenarioParams)
          arboLoadedFromServerRef.current = true
          setArborescenceVersion((v) => v + 1)
        }

        pushToast(
          'success',
          `Société "${mapped.name}" créée sur Nextcloud (${created.folderPath})`
        )
        return mapped
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la création de la société')
        )
        return null
      }
    },
    [pushToast]
  )

  const deleteEntity = useCallback(
    async (entityId: string) => {
      if (entities.length <= 1) {
        pushToast('error', 'Au moins une structure doit rester dans le groupe')
        return
      }
      const snapshot = entities
      const remaining = entities.filter((e) => e.id !== entityId)
      setEntities(remaining)
      if (activeEntityId === entityId && remaining[0]) {
        setActiveEntityIdState(remaining[0].id)
      }

      try {
        await companyApi.deleteCompany(entityId)
        const nextNodes = latestArboRef.current.nodes.filter(
          (n) => n.id !== entityId && n.entityId !== entityId
        )
        const nextEdges = latestArboRef.current.edges.filter(
          (e) => e.source !== entityId && e.target !== entityId
        )
        persistArborescence(
          nextNodes,
          nextEdges,
          latestArboRef.current.simulationAmount,
          true
        )
        setArborescenceVersion((v) => v + 1)
        pushToast('success', 'Société supprimée de Nextcloud')
      } catch (err) {
        setEntities(snapshot)
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la suppression de la société')
        )
      }
    },
    [activeEntityId, entities, persistArborescence, pushToast]
  )

  const addRule = useCallback(
    async (
      title: string,
      category: 'legal' | 'custom',
      type: string,
      value: string,
      description: string = ''
    ): Promise<CompanyRule | null> => {
      if (!activeEntity?.id) return null
      try {
        const created = await companyApi.addRule(activeEntity.id, {
          title,
          category,
          type,
          value,
          active: true,
          description,
        })
        setRules((prev) => [created, ...prev])
        pushToast('success', 'Règle enregistrée sur Nextcloud')
        return created
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, "Échec de l'enregistrement de la règle")
        )
        return null
      }
    },
    [activeEntity?.id, pushToast]
  )

  const toggleRule = useCallback(
    async (ruleId: string) => {
      const target = rules.find((r) => r.id === ruleId)
      if (!target) return

      const nextActive = !target.active
      setRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, active: nextActive } : r))
      )

      try {
        await companyApi.updateRule(target.entityId, ruleId, {
          active: nextActive,
        })
      } catch (err) {
        setRules((prev) =>
          prev.map((r) =>
            r.id === ruleId ? { ...r, active: target.active } : r
          )
        )
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de modifier la règle')
        )
      }
    },
    [pushToast, rules]
  )

  const deleteRule = useCallback(
    async (ruleId: string) => {
      const target = rules.find((r) => r.id === ruleId)
      if (!target) return

      const snapshot = rules
      setRules((prev) => prev.filter((r) => r.id !== ruleId))

      try {
        await companyApi.deleteRule(target.entityId, ruleId)
        pushToast('info', 'Règle supprimée')
      } catch (err) {
        setRules(snapshot)
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de supprimer la règle')
        )
      }
    },
    [pushToast, rules]
  )

  const uploadFiles = useCallback(
    async (
      fileList: FileList | File[],
      onProgress?: (percent: number) => void
    ): Promise<CompanyDocument[]> => {
      if (!activeEntity?.id) return []
      try {
        const uploaded = await companyApi.uploadCompanyFiles(
          activeEntity.id,
          fileList,
          onProgress
        )
        setDocumentsByEntity((prev) => {
          const existing = prev[activeEntity.id] ?? []
          const uploadedNames = new Set(uploaded.map((u) => u.name))
          const filtered = existing.filter((d) => !uploadedNames.has(d.name))
          return {
            ...prev,
            [activeEntity.id]: [...uploaded, ...filtered],
          }
        })
        pushToast(
          'success',
          `${uploaded.length} document(s) sauvegardé(s) dans ${activeEntity.name} (Nextcloud)`
        )
        return uploaded
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, "Échec de l'import vers Nextcloud")
        )
        return []
      }
    },
    [activeEntity?.id, activeEntity?.name, pushToast]
  )

  const uploadDocument = useCallback(
    async (file: File): Promise<CompanyDocument | null> => {
      const res = await uploadFiles([file])
      return res[0] ?? null
    },
    [uploadFiles]
  )

  const downloadDocument = useCallback(
    async (filename: string) => {
      if (!activeEntity?.id) return
      try {
        const savedPath = await companyApi.downloadCompanyFile(activeEntity.id, filename)
        if (savedPath) {
          pushToast('success', `Document enregistré : ${savedPath}`)
        }
      } catch (err) {
        pushToast(
          'error',
          getErrorMessage(err, `Impossible de télécharger ${filename}`)
        )
      }
    },
    [activeEntity?.id, pushToast]
  )

  const deleteDocument = useCallback(
    async (filenameOrId: string) => {
      if (!activeEntity?.id) return
      const currentDocs = documentsByEntity[activeEntity.id] ?? []
      const target = currentDocs.find(
        (d) => d.name === filenameOrId || d.id === filenameOrId
      )
      const filename = target?.name ?? filenameOrId

      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: (prev[activeEntity.id] ?? []).filter(
          (d) => d.name !== filename && d.id !== filenameOrId
        ),
      }))

      try {
        await companyApi.deleteCompanyFile(activeEntity.id, filename)
        pushToast('info', `Document "${filename}" supprimé de Nextcloud`)
      } catch (err) {
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: currentDocs,
        }))
        pushToast(
          'error',
          getErrorMessage(err, 'Échec de la suppression du document')
        )
      }
    },
    [activeEntity?.id, documentsByEntity, pushToast]
  )

  const updateDocumentMeta = useCallback(
    async (
      filename: string,
      meta: Partial<
        Pick<CompanyDocument, 'category' | 'amountTTC' | 'revolutMatched'>
      >
    ) => {
      if (!activeEntity?.id) return
      const currentDocs = documentsByEntity[activeEntity.id] ?? []
      setDocumentsByEntity((prev) => ({
        ...prev,
        [activeEntity.id]: (prev[activeEntity.id] ?? []).map((d) =>
          d.name === filename ? { ...d, ...meta } : d
        ),
      }))

      try {
        const updated = await companyApi.updateCompanyFileMeta(
          activeEntity.id,
          filename,
          meta
        )
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: (prev[activeEntity.id] ?? []).map((d) =>
            d.name === filename ? updated : d
          ),
        }))
        pushToast('success', 'Métadonnées du document mises à jour')
      } catch (err) {
        setDocumentsByEntity((prev) => ({
          ...prev,
          [activeEntity.id]: currentDocs,
        }))
        pushToast(
          'error',
          getErrorMessage(err, 'Impossible de mettre à jour le document')
        )
      }
    },
    [activeEntity?.id, documentsByEntity, pushToast]
  )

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
      createEntity,
      deleteEntity,
      refreshCompanies,
      transactions,
      activeEntityTransactions,
      rules,
      activeEntityRules,
      addRule,
      toggleRule,
      deleteRule,
      documents,
      activeEntityDocuments,
      uploadFiles,
      uploadDocument,
      downloadDocument,
      deleteDocument,
      updateDocumentMeta,
      refreshFiles,
      cashflowTimeframe,
      setCashflowTimeframe,
      cashflowPoints,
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
      fiscalRules,
      customFiscalRules,
      hiddenDefaultFiscalRuleIds,
      saveFiscalRulesState,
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
      createEntity,
      deleteEntity,
      refreshCompanies,
      transactions,
      activeEntityTransactions,
      rules,
      activeEntityRules,
      addRule,
      toggleRule,
      deleteRule,
      documents,
      activeEntityDocuments,
      uploadFiles,
      uploadDocument,
      downloadDocument,
      deleteDocument,
      updateDocumentMeta,
      refreshFiles,
      cashflowTimeframe,
      cashflowPoints,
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
      fiscalRules,
      customFiscalRules,
      hiddenDefaultFiscalRuleIds,
      saveFiscalRulesState,
      isLoadingCompanies,
      isLoadingFiles,
      isLoadingArborescence,
      apiError,
      toasts,
      pushToast,
      dismissToast,
      isNewEntityModalOpen,
      isNewRuleModalOpen,
    ]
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
