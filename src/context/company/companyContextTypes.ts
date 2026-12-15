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
  EdgeCurveType,
} from '../../types/company'
import type { CreateCompanyRulePayload } from '../../services/companyApi'
import type { ScenarioParams, SimulationResult } from '../../engine'
import type { FiscalRuleItem } from '../../data/fiscalRulesCatalog'

/** Options d'une création de société à partir d'un modèle (holding mère-fille, SCI…). */
export interface CreateEntityOptions {
  parentEntityId?: string
  taxRate?: number
  rules?: CreateCompanyRulePayload[]
}

export interface ArborescenceSnapshot {
  nodes: ArborescenceNode[]
  edges: ArborescenceEdge[]
  simulationAmount: number
  scenarioParams: ScenarioParams
}

export interface CompanyContextType {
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
    options?: CreateEntityOptions,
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
    description?: string,
  ) => Promise<CompanyRule | null>
  toggleRule: (ruleId: string) => Promise<void>
  deleteRule: (ruleId: string) => Promise<void>

  // Documents (Nextcloud WebDAV)
  documents: CompanyDocument[]
  activeEntityDocuments: CompanyDocument[]
  uploadFiles: (
    files: FileList | File[],
    onProgress?: (percent: number) => void,
  ) => Promise<CompanyDocument[]>
  uploadDocument: (file: File) => Promise<CompanyDocument | null>
  downloadDocument: (filename: string) => Promise<void>
  deleteDocument: (filenameOrId: string) => Promise<void>
  updateDocumentMeta: (
    filename: string,
    meta: Partial<
      Pick<CompanyDocument, 'category' | 'amountTTC' | 'revolutMatched'>
    >,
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
    immediate?: boolean,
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
  updateEdgeTaxOption: (edgeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => void
  updateNodeTaxOption: (nodeId: string, taxOption: 'PFU' | 'BAREME' | undefined) => void
  updateNodeFiscalParts: (nodeId: string, fiscalParts: number) => void
  upsertOwnershipEdge: (
    ownerId: string,
    targetId: string,
    holdingPercent: number,
    holdingYears?: number,
  ) => void
  toggleActorRuleOverride: (nodeId: string, ruleId: string, enabled: boolean) => void
  addActorRule: (nodeId: string, ruleId: string) => void
  removeActorRule: (nodeId: string, ruleId: string) => void
  importScenarioGraph: (
    nodes: ArborescenceNode[],
    edges: ArborescenceEdge[],
    scenario: ScenarioParams,
    testModeOnly: boolean,
  ) => void
  updateEdgeGeometry: (
    edgeId: string,
    patch: {
      curveType?: EdgeCurveType
      sourceHandle?: string
      targetHandle?: string
    },
  ) => void
  fiscalRules: FiscalRuleItem[]
  customFiscalRules: FiscalRuleItem[]
  hiddenDefaultFiscalRuleIds: string[]
  saveFiscalRulesState: (
    nextCustom: FiscalRuleItem[],
    nextHidden?: string[],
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
