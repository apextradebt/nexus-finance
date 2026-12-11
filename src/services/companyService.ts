import type {
  CompanyEntity,
  RevolutTransaction,
  CompanyRule,
  CompanyDocument,
  CashflowPoint,
  TaxSimulationResult
} from '../types/company'


export const DEFAULT_TRANSACTIONS: RevolutTransaction[] = []

export const DEFAULT_RULES: CompanyRule[] = []

export const DEFAULT_DOCUMENTS: CompanyDocument[] = []

export const CASHFLOW_HISTORY: Record<string, CashflowPoint[]> = {
  '3M': [
    { period: 'Septembre', incomes: 0, expenses: 0, net: 0 },
    { period: 'Octobre', incomes: 0, expenses: 0, net: 0 },
    { period: 'Novembre', incomes: 0, expenses: 0, net: 0 }
  ],
  '6M': [
    { period: 'Juin', incomes: 0, expenses: 0, net: 0 },
    { period: 'Juillet', incomes: 0, expenses: 0, net: 0 },
    { period: 'Août', incomes: 0, expenses: 0, net: 0 },
    { period: 'Septembre', incomes: 0, expenses: 0, net: 0 },
    { period: 'Octobre', incomes: 0, expenses: 0, net: 0 },
    { period: 'Novembre', incomes: 0, expenses: 0, net: 0 }
  ],
  '1A': [
    { period: 'T1', incomes: 0, expenses: 0, net: 0 },
    { period: 'T2', incomes: 0, expenses: 0, net: 0 },
    { period: 'T3', incomes: 0, expenses: 0, net: 0 },
    { period: 'T4 (Est.)', incomes: 0, expenses: 0, net: 0 }
  ]
}

const STORAGE_KEYS = {
  ENTITIES: 'erp_company_entities_v1',
  TRANSACTIONS: 'erp_company_transactions_v1',
  RULES: 'erp_company_rules_v1',
  DOCUMENTS: 'erp_company_documents_v1',
  ACTIVE_ENTITY: 'erp_company_active_entity_v1',
  ROLE: 'erp_company_user_role_v1'
}

export const CompanyService = {
  getEntities(): CompanyEntity[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTITIES)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as CompanyEntity[]) : []
    } catch {
      return []
    }
  },
  saveEntities(entities: CompanyEntity[]) {
    localStorage.setItem(STORAGE_KEYS.ENTITIES, JSON.stringify(entities))
  },

  getTransactions(): RevolutTransaction[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)
      if (!raw) return DEFAULT_TRANSACTIONS
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as RevolutTransaction[]) : DEFAULT_TRANSACTIONS
    } catch {
      return DEFAULT_TRANSACTIONS
    }
  },
  saveTransactions(txs: RevolutTransaction[]) {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs))
  },

  getRules(): CompanyRule[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RULES)
      if (!raw) return DEFAULT_RULES
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as CompanyRule[]) : DEFAULT_RULES
    } catch {
      return DEFAULT_RULES
    }
  },
  saveRules(rules: CompanyRule[]) {
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules))
  },

  getDocuments(): CompanyDocument[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DOCUMENTS)
      if (!raw) return DEFAULT_DOCUMENTS
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as CompanyDocument[]) : DEFAULT_DOCUMENTS
    } catch {
      return DEFAULT_DOCUMENTS
    }
  },
  saveDocuments(docs: CompanyDocument[]) {
    localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(docs))
  },

  getActiveEntityId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_ENTITY) || ''
  },
  saveActiveEntityId(id: string) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ENTITY, id)
  },

  /**
   * Calculates the exact fiscal optimization between:
   * 1. Direct distribution to individual without Holding (flat tax 30% + IS standard)
   * 2. Distribution via Holding under Mother-Daughter regime (IS standard on sub, 95% exempt at Holding, reinvestment in SCI)
   */
  calculateTaxOptimization(inputAmount: number): TaxSimulationResult {
    // 1. Without Holding (Direct exit to physical person)
    // 25% IS on profit, then 30% Flat Tax on remaining dividend
    const withoutCorporateTax = inputAmount * 0.25 // 25 000 €
    const remainingAfterIS = inputAmount - withoutCorporateTax // 75 000 €
    const flatTax = remainingAfterIS * 0.30 // 22 500 €
    const withoutNet = remainingAfterIS - flatTax // 52 500 €
    const withoutTotalTaxes = withoutCorporateTax + flatTax // 47 500 €

    // 2. With Holding (Mother-Daughter Regime - CGI art. 145 / 216)
    // - Management fees of 15% deductible from operating company
    const managementFee = inputAmount * 0.15 // 15 000 € deductible!
    const taxableSubAmount = inputAmount - managementFee // 85 000 €
    const withCorporateTax = taxableSubAmount * 0.25 // 21 250 €
    const netDividendToHolding = taxableSubAmount - withCorporateTax // 63 750 €

    // At Holding level: 95% exempt, only 5% share quote taxed at 25% (effective 1.25%)
    const shareQuoteTax = netDividendToHolding * 0.05 * 0.25 // ~797 €
    const totalWithTaxes = withCorporateTax + shareQuoteTax // 22 047 €

    // Total cash preserved inside the group (Holding + Management Fees + SCI capability)
    const holdingKept = netDividendToHolding - shareQuoteTax + managementFee // ~77 953 €

    const taxSavingsAmount = Math.max(0, withoutTotalTaxes - totalWithTaxes)
    const taxSavingsPercent = Math.round((taxSavingsAmount / withoutTotalTaxes) * 100)

    return {
      inputAmount,
      withoutHolding: {
        corporateTax: Math.round(withoutCorporateTax),
        flatTax: Math.round(flatTax),
        netReceived: Math.round(withoutNet),
        totalTaxes: Math.round(withoutTotalTaxes)
      },
      withHolding: {
        taxExemptQuota: Math.round(netDividendToHolding * 0.95),
        shareQuoteTax: Math.round(shareQuoteTax),
        holdingTreasuryKept: Math.round(holdingKept),
        managementFeeDeduction: Math.round(managementFee),
        reinvestedInSCI: Math.round(holdingKept * 0.5), // Example 50% cash available for SCI
        totalTaxes: Math.round(totalWithTaxes),
        taxSavingsAmount: Math.round(taxSavingsAmount),
        taxSavingsPercent
      }
    }
  },

  /**
   * Stub for Revolut Business API real-time sync
   */
  async fetchRevolutCashflow(entityId: string): Promise<boolean> {
    console.info(`[CompanyService] Fetching Revolut Business API cashflow for entity: ${entityId}`)
    return new Promise((resolve) => setTimeout(() => resolve(true), 350))
  },

  /**
   * Stub for document upload to entity storage
   */
  async uploadEntityFile(entityId: string, file: File): Promise<CompanyDocument> {
    console.info(`[CompanyService] Uploading document "${file.name}" to entity: ${entityId}`)
    return new Promise((resolve) => {
      setTimeout(() => {
        const isClient = file.name.toLowerCase().includes('client') || file.name.toLowerCase().includes('fac')
        const isDevis = file.name.toLowerCase().includes('devis')
        const cat: CompanyDocument['category'] = isDevis ? 'Devis' : isClient ? 'Facture client' : 'Facture fournisseur'

        const newDoc: CompanyDocument = {
          id: 'doc-' + Date.now(),
          entityId,
          name: file.name,
          size: file.size,
          category: cat,
          amountTTC: Math.floor(Math.random() * 8000) + 1200,
          date: 'À l instant',
          revolutMatched: false
        }
        resolve(newDoc)
      }, 500)
    })
  }
}
