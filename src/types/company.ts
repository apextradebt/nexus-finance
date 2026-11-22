export type UserRole = 'GERANT' | 'ADMIN' | 'COLLABORATEUR'

export type EntityType = 'Holding' | 'SAS' | 'SCI' | 'SARL' | 'EURL'

export type TaxRegime = 'IS - Régime Mère-Fille' | 'IS Standard' | 'IR'

export interface CompanyEntity {
  id: string
  name: string
  type: EntityType
  manager: string
  capital: number
  taxRegime: TaxRegime
  revolutIban: string
  revolutBalance: number
  taxRate: number // in percentage (e.g. 25 for 25%)
  parentEntityId?: string
  description?: string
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
  size: number
  category: 'Facture client' | 'Facture fournisseur' | 'Devis'
  amountTTC: number
  date: string
  revolutMatched: boolean
  matchedTransactionId?: string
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
