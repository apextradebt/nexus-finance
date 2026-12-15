import type { ActorCategory, EntityType } from '../types/company'

export const ETAT_NODE_ID = '__etat__' as const

export type FlowType =
  | 'CA'
  | 'SALAIRE'
  | 'DIVIDENDES'
  | 'MANAGEMENT_FEES'
  | 'LOYER'
  | 'REINVESTISSEMENT'
  | 'PRET_INTRAGROUPE'
  | 'IS'
  | 'IR_GLOBAL'

export type SelectableFlowType = Exclude<FlowType, 'IS' | 'IR_GLOBAL'>

export const SELECTABLE_FLOW_TYPES: SelectableFlowType[] = [
  'CA',
  'SALAIRE',
  'DIVIDENDES',
  'MANAGEMENT_FEES',
  'LOYER',
  'REINVESTISSEMENT',
  'PRET_INTRAGROUPE',
]

export const FLOW_TYPE_META: Record<
  SelectableFlowType,
  {
    label: string
    shortLabel: string
    color: string
    lineStyle: 'solid' | 'dashed' | 'dotted'
    priority: number
  }
> = {
  CA: {
    label: "Chiffre d'affaires",
    shortLabel: 'CA',
    color: '#10B981',
    lineStyle: 'solid',
    priority: 10,
  },
  SALAIRE: {
    label: 'Salaire dirigeant',
    shortLabel: 'Salaire',
    color: '#8B5CF6',
    lineStyle: 'dotted',
    priority: 20,
  },
  MANAGEMENT_FEES: {
    label: 'Management fees',
    shortLabel: 'Fees',
    color: '#0EA5E9',
    lineStyle: 'dashed',
    priority: 20,
  },
  LOYER: {
    label: 'Loyer immobilier',
    shortLabel: 'Loyer',
    color: '#F59E0B',
    lineStyle: 'solid',
    priority: 20,
  },
  DIVIDENDES: {
    label: 'Dividendes',
    shortLabel: 'Dividendes',
    color: '#6366F1',
    lineStyle: 'dashed',
    priority: 40,
  },
  REINVESTISSEMENT: {
    label: 'Réinvestissement',
    shortLabel: 'Réinvest.',
    color: '#14B8A6',
    lineStyle: 'dashed',
    priority: 40,
  },
  PRET_INTRAGROUPE: {
    label: 'Prêt / Convention trésorerie',
    shortLabel: 'Prêt',
    color: '#64748B',
    lineStyle: 'dotted',
    priority: 40,
  },
}

export type ActorKind = EntityType | 'Client' | 'Etat'

export type CalculationType =
  | 'FIXED_RATE'
  | 'PROGRESSIVE_BRACKETS'
  | 'MERE_FILLE_QPFC'
  | 'PUBLICODES'
  | 'CUSTOM_FORMULA'

export type TaxDestination = 'ETAT_FISC' | 'URSSAF' | 'NONE'

export interface RuleCondition {
  minHoldingPercent?: number
  maxHoldingPercent?: number
  minHoldingYears?: number
  taxRegime?: 'IS' | 'IR'
  taxOption?: 'PFU' | 'BAREME'
  minBaseAmount?: number
  maxBaseAmount?: number
}

export interface RuleBracket {
  /** Plafond de la tranche en euros ; null = pas de plafond */
  upTo: number | null
  /** Taux décimal (ex: 0.15 pour 15 %, 0.25 pour 25 %) */
  rate: number
}

export interface RuleParameters {
  /** Taux fixe décimal (ex: 0.30 pour 30 %) */
  rate?: number
  /** Tranches progressives (IS ou IR) */
  brackets?: RuleBracket[]
  /** Quote-part de frais et charges (ex: 0.05 pour 5 %) */
  qpfRate?: number
  /** Taux d'IS appliqué sur la QPFC (ex: 0.25 pour 25 %) */
  isRate?: number
  /** Abattement décimal (ex: 0.40 pour 40 % sur dividendes au barème) */
  abatementRate?: number
  /** Prélèvements sociaux sur le montant brut (ex: 0.186 pour 18,6 % en 2026) */
  socialLeviesRate?: number
  /** CSG déductible du revenu imposable à l'IR (ex: 0.068 pour 6,8 %) */
  deductibleCsgRate?: number
  /** Plafond annuel de la Sécurité Sociale (PASS 2026) */
  passCeiling?: number
  /** SMIC annuel brut de référence */
  smicAnnual?: number
  /** Clé ou scénario Publicodes (ex: 'sas_president_salary' ou 'pfu_dividendes') */
  publicodesRule?: string
  /** Formule arithmétique sécurisée (sans eval), ex: 'base * 0.05 * 0.25' */
  formula?: string
}

export interface PublicodesValidationStatus {
  status: 'concordant' | 'ecart' | 'non_verifie'
  referenceValue?: number
  computedValue?: number
  deltaPercent?: number
  checkedAt?: string
  source?: 'publicodes'
  detail?: string
}

export interface ExecutableFiscalRule {
  id: string
  title: string
  description?: string
  executable?: boolean
  flowTypes?: FlowType[]
  sourceActorTypes?: ActorKind[]
  targetActorTypes?: ActorKind[]
  conditions?: RuleCondition[]
  calculationType?: CalculationType
  parameters?: RuleParameters
  executionPriority?: number
  taxDestination?: TaxDestination
  sourceLabel?: string
  sourceUrl?: string
  legiArticleId?: string
  validUntil?: string
  validationStatus?: PublicodesValidationStatus
}

export interface ActorNode {
  id: string
  name: string
  actorType: ActorKind
  category: ActorCategory
  taxRegime: 'IS' | 'IR'
  baseBalance: number
  entityId?: string
  /** Option fiscale spécifique à cet acteur (ex: Personne physique : PFU ou Barème) */
  taxOption?: 'PFU' | 'BAREME'
  /** Nombre de parts fiscales du foyer (défaut 1, pour le calcul du quotient familial IR) */
  fiscalParts?: number
  /** Règles fiscales explicitement attachées à cet acteur */
  ruleIds?: string[]
  /** Surcharges on/off de règles fiscales sur cet acteur */
  ruleOverrides?: Record<string, boolean>
}

export interface OwnershipEdge {
  id: string
  /** Acteur détenteur (ex: Holding ou Personne physique) */
  ownerId: string
  /** Société détenue (ex: SAS filiale) */
  targetId: string
  /** Pourcentage de détention (0-100) */
  holdingPercent: number
  /** Durée de détention en années */
  holdingYears: number
}

export type FlowInputMode = 'FIXED' | 'PERCENT_OF_PROFIT' | 'RESIDUAL'

export interface FlowEdge {
  id: string
  sourceId: string
  targetId: string
  flowType: SelectableFlowType
  inputMode: FlowInputMode
  /** Montant en € (FIXED) ou pourcentage 0-100 (PERCENT_OF_PROFIT) */
  amount: number
  taxOption?: 'PFU' | 'BAREME'
  /** Permet d'activer/désactiver manuellement des règles par ID sur ce flux */
  ruleOverrides?: Record<string, boolean>
  label?: string
}

export interface ScenarioParams {
  globalRevenue?: number
  defaultTaxOption: 'PFU' | 'BAREME'
}

export interface SimulationInput {
  actors: ActorNode[]
  ownershipEdges: OwnershipEdge[]
  flowEdges: FlowEdge[]
  rules: ExecutableFiscalRule[]
  scenario?: ScenarioParams
}

export interface FluxContext {
  flow: FlowEdge
  montantBrut: number
  sourceActor: ActorNode
  targetActor: ActorNode
  holdingPercent: number
  holdingYears: number
  taxOption: 'PFU' | 'BAREME'
}

export interface TaxLevy {
  ruleId: string
  ruleTitle: string
  destination: 'ETAT_FISC' | 'URSSAF'
  amount: number
  rateEffective: number
}

export interface AppliedRuleTrace {
  ruleId: string
  ruleTitle: string
  calculationType: CalculationType
  taxDestination: TaxDestination
  amount: number
  trace: string[]
  sourceLabel?: string
  sourceUrl?: string
  legiArticleId?: string
  validationStatus?: PublicodesValidationStatus
}

export interface MereFilleStatus {
  applicable: boolean
  holdingPercent: number
  holdingYears: number
  taxableSharePercent: number
  taxableBase: number
  reason: string
}

export interface FluxResult {
  flowId: string
  sourceId: string
  targetId: string
  flowType: SelectableFlowType
  label: string
  montantBrut: number
  montantNetRecu: number
  prelevements: TaxLevy[]
  totalPrelevements: number
  appliedRules: AppliedRuleTrace[]
  matchedRuleIds: string[]
  disabledRuleIds: string[]
  traceCalcul: string[]
  /** Présent sur les dividendes entre deux sociétés à l'IS */
  mereFilleStatus?: MereFilleStatus
}

export interface ActorAccount {
  actorId: string
  name: string
  actorType: ActorKind
  category: ActorCategory
  taxRegime: 'IS' | 'IR'
  entreesBrutes: number
  sortiesBrutes: number
  chargesDeductibles: number
  resultatAvantIS: number
  impotSocietes: number
  cotisationsSociales: number
  impotRevenu: number
  resultatNet: number
  tresorerieNette: number
  traceIS: string[]
  traceIR: string[]
}

export interface SimulationResult {
  fluxResults: FluxResult[]
  accountsByActorId: Record<string, ActorAccount>
  etatNode: {
    id: typeof ETAT_NODE_ID
    impots: number
    urssaf: number
    total: number
  }
  kpis: {
    chiffreAffairesTotal: number
    revenuNetTotal: number
    totalImpotsEtCotisations: number
    tauxEffectifGlobal: number
  }
}
