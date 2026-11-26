export type UserRole = 'GERANT' | 'ADMIN' | 'COLLABORATEUR'

export type EntityType = 'Holding' | 'SAS' | 'SCI' | 'SARL' | 'EURL' | 'Compte perso'

export type TaxRegime = 'IS - Régime Mère-Fille' | 'IS Standard' | 'IR'

export type ActorCategory = 'holding' | 'company' | 'asset' | 'person' | 'client' | 'etat'
export type EdgeStyleType = 'solid' | 'dashed' | 'dotted'
export type EdgeCurveType = 'default' | 'smoothstep' | 'straight'

export interface CompanyEntity {
  id: string
  name: string
  type: EntityType
  manager: string
  capital: number
  taxRegime: TaxRegime | string
  revolutIban: string
  revolutBalance: number
  taxRate: number // in percentage (e.g. 25 for 25%)
  parentEntityId?: string
  description?: string
  folderPath?: string
}

export interface RevolutTransaction {
  id: string
  entityId: string
  date: string
  counterparty: string
  amount: number // positive for credit, negative for debit
  type: 'credit' | 'debit'
  category: string
  status: 'Rapproché' | 'En attente' | 'Non rapproché'
  matchedDocumentName?: string
}

export interface CompanyRule {
  id: string
  entityId: string
  title: string
  category: 'legal' | 'custom'
  type: string
  value: string
  active: boolean
  description?: string
}

export interface CompanyDocument {
  id: string
  entityId: string
  name: string
  path?: string
  size: number
  mimeType?: string
  extension?: string
  lastModified?: string
  category: 'Facture client' | 'Facture fournisseur' | 'Devis'
  amountTTC: number
  date: string
  revolutMatched: boolean
  matchedTransactionId?: string
}

export interface ArborescenceNode {
  id: string
  position: { x: number; y: number }
  label: string
  category: ActorCategory
  badge: string
  amount?: number
  subtitle?: string
  tag?: string
  entityId?: string
}

export interface ArborescenceEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
  flowType: string
  amount?: string
  color: string
  lineStyle: EdgeStyleType
  curveType: EdgeCurveType
  animated: boolean
}

export interface CompanyToast {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

export interface CashflowPoint {
  period: string
  incomes: number
  expenses: number
  net: number
}

export interface TaxSimulationResult {
  inputAmount: number
  withoutHolding: {
    corporateTax: number
    flatTax: number
    netReceived: number
    totalTaxes: number
  }
  withHolding: {
    taxExemptQuota: number
    shareQuoteTax: number
    holdingTreasuryKept: number
    managementFeeDeduction: number
    reinvestedInSCI: number
    totalTaxes: number
    taxSavingsAmount: number
    taxSavingsPercent: number
  }
}
