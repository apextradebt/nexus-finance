import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import type {
  UserRole,
  CompanyEntity,
  EntityType,
  TaxRegime,
  RevolutTransaction,
  CompanyRule,
  CompanyDocument,
  CashflowPoint
} from '../types/company'
import { CompanyService, CASHFLOW_HISTORY } from '../services/companyService'

interface CompanyContextType {
  // RBAC
  userRole: UserRole
  setUserRole: (role: UserRole) => void
  hasAccess: boolean

  // Navigation tab inside Company screen
  activeTab: 'schemas' | 'files' | 'arborescence'
  setActiveTab: (tab: 'schemas' | 'files' | 'arborescence') => void

  // Entities
  entities: CompanyEntity[]
  activeEntity: CompanyEntity
  setActiveEntityId: (id: string) => void
  createEntity: (
    name: string,
    type: EntityType,
    manager: string,
    capital: number,
    taxRegime: TaxRegime,
    revolutIban: string
  ) => CompanyEntity

  // Transactions (Revolut Business)
  transactions: RevolutTransaction[]
  activeEntityTransactions: RevolutTransaction[]

  // Rules
  rules: CompanyRule[]
  activeEntityRules: CompanyRule[]
  addRule: (title: string, category: 'legal' | 'custom', type: string, value: string, description?: string) => CompanyRule
  toggleRule: (ruleId: string) => void
  deleteRule: (ruleId: string) => void

  // Documents
  documents: CompanyDocument[]
  activeEntityDocuments: CompanyDocument[]
  uploadDocument: (file: File) => Promise<CompanyDocument>
  deleteDocument: (docId: string) => void

  // Cashflow
  cashflowTimeframe: '3M' | '6M' | '1A'
  setCashflowTimeframe: (tf: '3M' | '6M' | '1A') => void
  cashflowPoints: CashflowPoint[]

  // Arborescence Simulation
  simulationAmount: number
  setSimulationAmount: (amt: number) => void

  // Modals
  isNewEntityModalOpen: boolean
  setIsNewEntityModalOpen: (open: boolean) => void
  isNewRuleModalOpen: boolean
  setIsNewRuleModalOpen: (open: boolean) => void
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined)

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userRole, setUserRole] = useState<UserRole>('GERANT')
  const [activeTab, setActiveTab] = useState<'schemas' | 'files' | 'arborescence'>('schemas')

  const [entities, setEntities] = useState<CompanyEntity[]>(() => CompanyService.getEntities())
  const [activeEntityId, setActiveEntityIdState] = useState<string>(() => CompanyService.getActiveEntityId())
  const [transactions] = useState<RevolutTransaction[]>(() => CompanyService.getTransactions())
  const [rules, setRules] = useState<CompanyRule[]>(() => CompanyService.getRules())
  const [documents, setDocuments] = useState<CompanyDocument[]>(() => CompanyService.getDocuments())

  const [cashflowTimeframe, setCashflowTimeframe] = useState<'3M' | '6M' | '1A'>('3M')
  const [simulationAmount, setSimulationAmount] = useState<number>(100000)

  const [isNewEntityModalOpen, setIsNewEntityModalOpen] = useState(false)
  const [isNewRuleModalOpen, setIsNewRuleModalOpen] = useState(false)

  // LocalStorage persistence
  useEffect(() => {
    CompanyService.saveEntities(entities)
  }, [entities])

  useEffect(() => {
    CompanyService.saveTransactions(transactions)
  }, [transactions])

  useEffect(() => {
    CompanyService.saveRules(rules)
  }, [rules])

  useEffect(() => {
    CompanyService.saveDocuments(documents)
  }, [documents])

  useEffect(() => {
    CompanyService.saveActiveEntityId(activeEntityId)
  }, [activeEntityId])

  const hasAccess = userRole === 'ADMIN' || userRole === 'GERANT'

  const activeEntity = useMemo(
    () => entities.find((e) => e.id === activeEntityId) || entities[0],
    [entities, activeEntityId]
  )

  const activeEntityTransactions = useMemo(
    () => transactions.filter((t) => t.entityId === activeEntity.id),
    [transactions, activeEntity.id]
  )

  const activeEntityRules = useMemo(
    () => rules.filter((r) => r.entityId === activeEntity.id),
    [rules, activeEntity.id]
  )

  const activeEntityDocuments = useMemo(
    () => documents.filter((d) => d.entityId === activeEntity.id),
    [documents, activeEntity.id]
  )

  const cashflowPoints = useMemo(
    () => CASHFLOW_HISTORY[cashflowTimeframe] || CASHFLOW_HISTORY['3M'],
    [cashflowTimeframe]
  )

  const setActiveEntityId = useCallback((id: string) => {
    setActiveEntityIdState(id)
  }, [])

  const createEntity = useCallback((
    name: string,
    type: EntityType,
    manager: string,
    capital: number,
    taxRegime: TaxRegime,
    revolutIban: string
  ): CompanyEntity => {
    const newEnt: CompanyEntity = {
      id: 'ent-' + Date.now(),
      name,
      type,
      manager,
      capital,
      taxRegime,
      revolutIban: revolutIban || 'FR76 1005 7000 ' + Math.floor(100000000000 + Math.random() * 900000000000),
      revolutBalance: capital * 0.4,
      taxRate: type === 'Holding' ? 1.25 : 25,
      description: `Structure ${type} administrée par ${manager}.`
    }
    setEntities((prev) => [...prev, newEnt])
    setActiveEntityIdState(newEnt.id)
    return newEnt
  }, [])

  const addRule = useCallback((
    title: string,
    category: 'legal' | 'custom',
    type: string,
    value: string,
    description: string = ''
  ): CompanyRule => {
    const newRule: CompanyRule = {
      id: 'rule-' + Date.now(),
      entityId: activeEntity.id,
      title,
      category,
      type,
      value,
      active: true,
      description
    }
    setRules((prev) => [newRule, ...prev])
    return newRule
  }, [activeEntity.id])

  const toggleRule = useCallback((ruleId: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r))
    )
  }, [])

  const deleteRule = useCallback((ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId))
  }, [])

  const uploadDocument = useCallback(async (file: File): Promise<CompanyDocument> => {
    const newDoc = await CompanyService.uploadEntityFile(activeEntity.id, file)
    setDocuments((prev) => [newDoc, ...prev])
    return newDoc
  }, [activeEntity.id])

  const deleteDocument = useCallback((docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId))
  }, [])

  const contextValue = useMemo<CompanyContextType>(() => ({
    userRole,
    setUserRole,
    hasAccess,
    activeTab,
    setActiveTab,
    entities,
    activeEntity,
    setActiveEntityId,
    createEntity,
    transactions,
    activeEntityTransactions,
    rules,
    activeEntityRules,
    addRule,
    toggleRule,
    deleteRule,
    documents,
    activeEntityDocuments,
    uploadDocument,
    deleteDocument,
    cashflowTimeframe,
    setCashflowTimeframe,
    cashflowPoints,
    simulationAmount,
    setSimulationAmount,
    isNewEntityModalOpen,
    setIsNewEntityModalOpen,
    isNewRuleModalOpen,
    setIsNewRuleModalOpen
  }), [
    userRole,
    hasAccess,
    activeTab,
    entities,
    activeEntity,
    setActiveEntityId,
    createEntity,
    transactions,
    activeEntityTransactions,
    rules,
    activeEntityRules,
    addRule,
    toggleRule,
    deleteRule,
    documents,
    activeEntityDocuments,
    uploadDocument,
    deleteDocument,
    cashflowTimeframe,
    cashflowPoints,
    simulationAmount,
    isNewEntityModalOpen,
    isNewRuleModalOpen
  ])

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
