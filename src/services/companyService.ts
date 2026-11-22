import type {
  CompanyEntity,
  RevolutTransaction,
  CompanyRule,
  CompanyDocument,
  CashflowPoint,
  TaxSimulationResult
} from '../types/company'

export const DEFAULT_ENTITIES: CompanyEntity[] = [
  {
    id: 'ent-holding',
    name: 'Holding Nexus',
    type: 'Holding',
    manager: 'Marc Delattre',
    capital: 500000,
    taxRegime: 'IS - Régime Mère-Fille',
    revolutIban: 'FR76 1005 7000 0123 4567 8901 234',
    revolutBalance: 485200,
    taxRate: 1.25,
    description: 'Société mère animatrice du groupe, détenant les participations des filiales opérationnelles et immobilières.'
  },
  {
    id: 'ent-sas-info',
    name: 'SAS Informatique',
    type: 'SAS',
    manager: 'Sophie Martin',
    capital: 100000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0234 5678 9012 345',
    revolutBalance: 142850,
    taxRate: 25,
    parentEntityId: 'ent-holding',
    description: 'Services d ingénierie logicielle, intégration cloud et cybersécurité pour grands comptes.'
  },
  {
    id: 'ent-sas-horlogerie',
    name: 'SAS Horlogerie',
    type: 'SAS',
    manager: 'Alexandre Roux',
    capital: 150000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0345 6789 0123 456',
    revolutBalance: 98400,
    taxRate: 25,
    parentEntityId: 'ent-holding',
    description: 'Conception et fabrication de composants horlogers de haute précision et mécanique de pointe.'
  },
  {
    id: 'ent-sci',
    name: 'SCI Patrimoine',
    type: 'SCI',
    manager: 'Marc Delattre',
    capital: 50000,
    taxRegime: 'IS Standard',
    revolutIban: 'FR76 1005 7000 0456 7890 1234 567',
    revolutBalance: 260000,
    taxRate: 15,
    parentEntityId: 'ent-holding',
    description: 'Détention et gestion du patrimoine immobilier d exploitation et foncier professionnel du groupe.'
  }
]

export const DEFAULT_TRANSACTIONS: RevolutTransaction[] = [
  {
    id: 'tx-01',
    entityId: 'ent-sas-info',
    date: '21 Nov 2026',
    counterparty: 'Client Apex Dynamics Corp',
    amount: 38400,
    type: 'credit',
    category: 'Virement commercial',
    status: 'Rapproché',
    matchedDocumentName: 'FAC-2026-118_ApexDynamics.pdf'
  },
  {
    id: 'tx-02',
    entityId: 'ent-sas-info',
    date: '19 Nov 2026',
    counterparty: 'AWS Cloud Services EMEA',
    amount: -4250,
    type: 'debit',
    category: 'Hébergement & Cloud',
    status: 'Rapproché',
    matchedDocumentName: 'AWS_Billing_Nov2026.pdf'
  },
  {
    id: 'tx-03',
    entityId: 'ent-sas-info',
    date: '16 Nov 2026',
    counterparty: 'Datadog France SAS',
    amount: -1890,
    type: 'debit',
    category: 'Monitoring & Observabilité',
    status: 'Rapproché',
    matchedDocumentName: 'Datadog_Invoice_Q4.pdf'
  },
  {
    id: 'tx-04',
    entityId: 'ent-sas-info',
    date: '14 Nov 2026',
    counterparty: 'Holding Nexus (Management Fees)',
    amount: -15000,
    type: 'debit',
    category: 'Frais de gestion intra-groupe',
    status: 'Rapproché',
    matchedDocumentName: 'Nexus_ManagementFees_Nov.pdf'
  },
  {
    id: 'tx-05',
    entityId: 'ent-sas-info',
    date: '10 Nov 2026',
    counterparty: 'Client Solaria Tech',
    amount: 24600,
    type: 'credit',
    category: 'Acompte projet',
    status: 'En attente'
  },
  {
    id: 'tx-06',
    entityId: 'ent-holding',
    date: '20 Nov 2026',
    counterparty: 'Dividendes SAS Informatique (Mère-Fille)',
    amount: 100000,
    type: 'credit',
    category: 'Dividendes exonérés 95%',
    status: 'Rapproché',
    matchedDocumentName: 'Distribution_Dividendes_2026.pdf'
  },
  {
    id: 'tx-07',
    entityId: 'ent-holding',
    date: '18 Nov 2026',
    counterparty: 'Apport SCI Patrimoine (Compte courant d associé)',
    amount: -60000,
    type: 'debit',
    category: 'Réinvestissement immobilier',
    status: 'Rapproché',
    matchedDocumentName: 'Convention_Pret_SCI_Nexus.pdf'
  }
]

export const DEFAULT_RULES: CompanyRule[] = [
  // Legal Rules for SAS Informatique
  {
    id: 'rule-l1',
    entityId: 'ent-sas-info',
    title: 'Exonération Régime Mère-Fille (95%)',
    category: 'legal',
    type: 'Fiscalité des dividendes',
    value: '95% exonéré (quote-part 5%)',
    active: true,
    description: 'Art. 145 et 216 du CGI. Les dividendes versés à la Holding sont exonérés à 95% d impôt sur les sociétés.'
  },
  {
    id: 'rule-l2',
    entityId: 'ent-sas-info',
    title: 'TVA 20% collectée et autoliquidation UE',
    category: 'legal',
    type: 'Taxes indirectes',
    value: '20% Normal / 0% Intra-UE',
    active: true,
    description: 'Déclaration mensuelle CA3 avec rapprochement automatique des débits Revolut.'
  },
  {
    id: 'rule-l3',
    entityId: 'ent-sas-info',
    title: 'Plafond amortissement véhicule électrique',
    category: 'legal',
    type: 'Amortissement fiscal',
    value: '30 000 € / véhicule',
    active: true,
    description: 'Déductibilité maximale fiscale pour les flottes professionnelles zéro émission.'
  },

  // Custom Rules for SAS Informatique
  {
    id: 'rule-c1',
    entityId: 'ent-sas-info',
    title: 'Remontée management fees 15% vers Holding',
    category: 'custom',
    type: 'Convention intra-groupe',
    value: '15% du CA HT mensuel',
    active: true,
    description: 'Rémunération des prestations stratégiques, juridiques et IT fournies par la société mère.'
  },
  {
    id: 'rule-c2',
    entityId: 'ent-sas-info',
    title: 'Alerte trésorerie basse < 15 000 €',
    category: 'custom',
    type: 'Sécurité de trésorerie',
    value: 'Seuil minimum 15 000 €',
    active: true,
    description: 'Notification push et email aux gérants en cas de passage sous le seuil de sécurité opérationnel.'
  },
  {
    id: 'rule-c3',
    entityId: 'ent-sas-info',
    title: 'Validation double gérance dépenses > 10 000 €',
    category: 'custom',
    type: 'Gouvernance & Dépenses',
    value: 'Plafond 10 000 €',
    active: true,
    description: 'Tout paiement sortant dépassant 10 000 € nécessite l approbation conjointe du gérant et du trésorier.'
  }
]

export const DEFAULT_DOCUMENTS: CompanyDocument[] = [
  {
    id: 'doc-01',
    entityId: 'ent-sas-info',
    name: 'FAC-2026-118_ApexDynamics.pdf',
    size: 420000,
    category: 'Facture client',
    amountTTC: 38400,
    date: '21 Nov 2026',
    revolutMatched: true,
    matchedTransactionId: 'tx-01'
  },
  {
    id: 'doc-02',
    entityId: 'ent-sas-info',
    name: 'AWS_Billing_Nov2026.pdf',
    size: 890000,
    category: 'Facture fournisseur',
    amountTTC: 4250,
    date: '19 Nov 2026',
    revolutMatched: true,
    matchedTransactionId: 'tx-02'
  },
  {
    id: 'doc-03',
    entityId: 'ent-sas-info',
    name: 'Datadog_Invoice_Q4.pdf',
    size: 240000,
    category: 'Facture fournisseur',
    amountTTC: 1890,
    date: '16 Nov 2026',
    revolutMatched: true,
    matchedTransactionId: 'tx-03'
  },
  {
    id: 'doc-04',
    entityId: 'ent-sas-info',
    name: 'Nexus_ManagementFees_Nov.pdf',
    size: 310000,
    category: 'Facture fournisseur',
    amountTTC: 15000,
    date: '14 Nov 2026',
    revolutMatched: true,
    matchedTransactionId: 'tx-04'
  },
  {
    id: 'doc-05',
    entityId: 'ent-sas-info',
    name: 'DEVIS-2026-092_CyberAudit_BanquePopulaire.pdf',
    size: 1150000,
    category: 'Devis',
    amountTTC: 54000,
    date: '08 Nov 2026',
    revolutMatched: false
  }
]

export const CASHFLOW_HISTORY: Record<string, CashflowPoint[]> = {
  '3M': [
    { period: 'Septembre', incomes: 112000, expenses: 74000, net: 38000 },
    { period: 'Octobre', incomes: 135000, expenses: 86000, net: 49000 },
    { period: 'Novembre', incomes: 148000, expenses: 82000, net: 66000 }
  ],
  '6M': [
    { period: 'Juin', incomes: 98000, expenses: 69000, net: 29000 },
    { period: 'Juillet', incomes: 104000, expenses: 72000, net: 32000 },
    { period: 'Août', incomes: 85000, expenses: 64000, net: 21000 },
    { period: 'Septembre', incomes: 112000, expenses: 74000, net: 38000 },
    { period: 'Octobre', incomes: 135000, expenses: 86000, net: 49000 },
    { period: 'Novembre', incomes: 148000, expenses: 82000, net: 66000 }
  ],
  '1A': [
    { period: 'T1', incomes: 290000, expenses: 210000, net: 80000 },
    { period: 'T2', incomes: 320000, expenses: 225000, net: 95000 },
    { period: 'T3', incomes: 301000, expenses: 205000, net: 96000 },
    { period: 'T4 (Est.)', incomes: 385000, expenses: 242000, net: 143000 }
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
    const raw = localStorage.getItem(STORAGE_KEYS.ENTITIES)
    return raw ? JSON.parse(raw) : DEFAULT_ENTITIES
  },
  saveEntities(entities: CompanyEntity[]) {
    localStorage.setItem(STORAGE_KEYS.ENTITIES, JSON.stringify(entities))
  },

  getTransactions(): RevolutTransaction[] {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)
    return raw ? JSON.parse(raw) : DEFAULT_TRANSACTIONS
  },
  saveTransactions(txs: RevolutTransaction[]) {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs))
  },

  getRules(): CompanyRule[] {
    const raw = localStorage.getItem(STORAGE_KEYS.RULES)
    return raw ? JSON.parse(raw) : DEFAULT_RULES
  },
  saveRules(rules: CompanyRule[]) {
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules))
  },

  getDocuments(): CompanyDocument[] {
    const raw = localStorage.getItem(STORAGE_KEYS.DOCUMENTS)
    return raw ? JSON.parse(raw) : DEFAULT_DOCUMENTS
  },
  saveDocuments(docs: CompanyDocument[]) {
    localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(docs))
  },

  getActiveEntityId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_ENTITY) || DEFAULT_ENTITIES[1].id // Default to SAS Informatique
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
