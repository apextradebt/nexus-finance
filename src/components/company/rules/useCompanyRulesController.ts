import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCompany } from '../../../context/CompanyContext'
import type { EntityType } from '../../../types/company'
import {
  ACTIVITY_TYPES,
  DEFAULT_FISCAL_RULES,
  type FiscalRuleItem,
  type RuleStatus,
} from '../../../data/fiscalRulesCatalog'
import {
  FALLBACK_BOSS_CATEGORIES,
  legalWatchApi,
  loadCachedBossRules,
  saveCachedBossRules,
  type BossCategory,
  type BossExtractedRule,
  type CrawlJobStatus,
  type CrawlMode,
} from '../../../services/legalWatchApi'
import { API_URL_CHANGED_EVENT } from '../../../services/apiConfig'

export function useCompanyRulesController() {
  const {
    activeEntity,
    pushToast,
    fiscalRules,
    customFiscalRules,
    hiddenDefaultFiscalRuleIds,
    saveFiscalRulesState,
  } = useCompany()

  const [selectedEntityType, setSelectedEntityType] = useState<EntityType | 'ALL'>(
    activeEntity?.type ?? 'ALL',
  )
  const [selectedActivity, setSelectedActivity] = useState('Toutes activités')
  const [statusFilter, setStatusFilter] = useState<RuleStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<FiscalRuleItem | null>(null)

  const [showAgentPanel, setShowAgentPanel] = useState(false)
  const [showReviewQueue, setShowReviewQueue] = useState(false)
  const [bossCategories, setBossCategories] = useState<BossCategory[]>(
    FALLBACK_BOSS_CATEGORIES,
  )
  const [bossApproved, setBossApproved] = useState<BossExtractedRule[]>(
    () => loadCachedBossRules().approved,
  )
  const [bossPending, setBossPending] = useState<BossExtractedRule[]>(
    () => loadCachedBossRules().pending,
  )
  const [lastCrawlAt, setLastCrawlAt] = useState<string | null>(
    () => loadCachedBossRules().lastCrawlAt,
  )
  const [crawlStatus, setCrawlStatus] = useState<CrawlJobStatus | null>(null)
  const [bossApiOffline, setBossApiOffline] = useState(false)

  useEffect(() => {
    if (activeEntity) {
      setSelectedEntityType(activeEntity.type)
    }
  }, [activeEntity])

  const refreshBossData = useCallback(async () => {
    try {
      const [cats, rulesRes] = await Promise.all([
        legalWatchApi.getCategories(),
        legalWatchApi.getRules(),
      ])
      setBossCategories(cats)
      setBossApproved(rulesRes.approved)
      setBossPending(rulesRes.pending)
      setLastCrawlAt(rulesRes.lastCrawlAt)
      setCrawlStatus(rulesRes.status)
      setBossApiOffline(false)
      saveCachedBossRules({
        approved: rulesRes.approved,
        pending: rulesRes.pending,
        lastCrawlAt: rulesRes.lastCrawlAt,
      })
    } catch {
      setBossApiOffline(true)
    }
  }, [])

  useEffect(() => {
    void refreshBossData()
    const onUrlChange = () => void refreshBossData()
    window.addEventListener(API_URL_CHANGED_EVENT, onUrlChange)
    return () => window.removeEventListener(API_URL_CHANGED_EVENT, onUrlChange)
  }, [refreshBossData])

  useEffect(() => {
    if (crawlStatus?.state !== 'running') return
    const timer = window.setInterval(() => {
      void legalWatchApi
        .getStatus()
        .then((next) => {
          setCrawlStatus(next)
          if (next.state !== 'running') {
            void refreshBossData()
          }
        })
        .catch(() => {})
    }, 2000)
    return () => window.clearInterval(timer)
  }, [crawlStatus?.state, refreshBossData])

  const handleStartCrawl = async (
    categoryIds: string[],
    maxPages: number,
    mode: CrawlMode,
    customQuery?: string,
  ) => {
    try {
      const existingHints = fiscalRules.map((r) => ({
        id: r.id,
        title: r.title,
        sourceUrl: r.sourceUrl,
      }))
      const next = await legalWatchApi.startCrawl(
        categoryIds,
        maxPages,
        mode,
        existingHints,
        customQuery,
      )
      setCrawlStatus(next)
      setBossApiOffline(false)
      pushToast('info', 'Interrogation de l’API Légifrance (PISTE) lancée...')
    } catch {
      setBossApiOffline(true)
      pushToast(
        'error',
        'Impossible de joindre ERP-API pour lancer la veille Légifrance',
      )
    }
  }

  const handleStopCrawl = async () => {
    try {
      const next = await legalWatchApi.stopCrawl()
      setCrawlStatus(next)
      await refreshBossData()
    } catch {
      // ignore
    }
  }

  const handleReviewRule = async (
    id: string,
    reviewStatus: 'approved' | 'rejected',
  ) => {
    try {
      await legalWatchApi.reviewRule(id, reviewStatus)
      await refreshBossData()
      pushToast(
        'success',
        reviewStatus === 'approved'
          ? 'Règle BOSS validée et ajoutée au catalogue'
          : 'Règle BOSS ignorée',
      )
    } catch {
      pushToast('error', 'Impossible de mettre à jour le statut de la règle')
    }
  }

  const handleApproveAll = async () => {
    try {
      const res = await legalWatchApi.approveAllPending()
      await refreshBossData()
      pushToast('success', `${res.approvedCount} règle(s) BOSS validée(s)`)
    } catch {
      pushToast('error', 'Impossible de valider les règles en attente')
    }
  }

  const bossAsCatalogItems = useMemo<FiscalRuleItem[]>(
    () =>
      bossApproved.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        description: r.description,
        entityTypes: r.entityTypes,
        activityTypes: r.activityTypes,
        sourceLabel: r.sourceLabel,
        sourceUrl: r.sourceUrl,
        validUntil: r.validUntil,
        isBossRule: true,
      })),
    [bossApproved],
  )

  const handleDeleteRule = async (rule: FiscalRuleItem) => {
    if (rule.isBossRule) {
      const nextApproved = bossApproved.filter((r) => r.id !== rule.id)
      setBossApproved(nextApproved)
      saveCachedBossRules({
        approved: nextApproved,
        pending: bossPending,
        lastCrawlAt,
      })
      try {
        await legalWatchApi.deleteRule(rule.id)
        pushToast('info', `Règle "${rule.title}" supprimée du stockage`)
      } catch {
        pushToast(
          'error',
          `Supprimée localement, mais ERP-API est inaccessible pour "${rule.title}"`,
        )
      }
      return
    }

    if (rule.isCustom) {
      const nextCustom = customFiscalRules.filter((r) => r.id !== rule.id)
      await saveFiscalRulesState(nextCustom)
      pushToast('info', `Règle "${rule.title}" supprimée sur Nextcloud`)
      return
    }

    const nextHidden = hiddenDefaultFiscalRuleIds.includes(rule.id)
      ? hiddenDefaultFiscalRuleIds
      : [...hiddenDefaultFiscalRuleIds, rule.id]
    await saveFiscalRulesState(customFiscalRules, nextHidden)
    pushToast('info', `Règle "${rule.title}" masquée sur Nextcloud`)
  }

  const allRules = useMemo(
    () => [...fiscalRules, ...bossAsCatalogItems],
    [fiscalRules, bossAsCatalogItems],
  )

  const availableActivities = useMemo(() => {
    const set = new Set<string>(ACTIVITY_TYPES)
    for (const r of [...customFiscalRules, ...bossAsCatalogItems]) {
      for (const act of r.activityTypes) set.add(act)
    }
    return Array.from(set)
  }, [customFiscalRules, bossAsCatalogItems])

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allRules.filter((rule) => {
      const matchesEntity =
        selectedEntityType === 'ALL' ||
        rule.entityTypes.includes(selectedEntityType)
      const matchesActivity =
        selectedActivity === 'Toutes activités' ||
        rule.activityTypes.includes('Toutes activités') ||
        rule.activityTypes.includes(selectedActivity)
      const matchesStatus = statusFilter === 'ALL' || rule.status === statusFilter
      const matchesSearch =
        !q ||
        rule.title.toLowerCase().includes(q) ||
        rule.description.toLowerCase().includes(q)
      return matchesEntity && matchesActivity && matchesStatus && matchesSearch
    })
  }, [allRules, selectedEntityType, selectedActivity, statusFilter, searchQuery])

  const defaultRuleIds = useMemo(
    () => new Set(DEFAULT_FISCAL_RULES.map((r) => r.id)),
    [],
  )
  const modifiedDefaultRuleIds = useMemo(
    () =>
      new Set(
        customFiscalRules
          .filter((r) => defaultRuleIds.has(r.id))
          .map((r) => r.id),
      ),
    [customFiscalRules, defaultRuleIds],
  )

  const handleSaveRule = (rule: FiscalRuleItem) => {
    const exists = customFiscalRules.some((r) => r.id === rule.id)
    const nextCustom = exists
      ? customFiscalRules.map((r) => (r.id === rule.id ? rule : r))
      : [rule, ...customFiscalRules]
    void saveFiscalRulesState(nextCustom)
    pushToast(
      'success',
      exists || defaultRuleIds.has(rule.id)
        ? `Règle « ${rule.title} » mise à jour (simulation recalculée)`
        : `Règle « ${rule.title} » ajoutée`,
    )
  }

  const handleResetDefaultRule = (rule: FiscalRuleItem) => {
    const nextCustom = customFiscalRules.filter((r) => r.id !== rule.id)
    void saveFiscalRulesState(nextCustom)
    pushToast('info', `Règle « ${rule.title} » réinitialisée par défaut`)
  }

  return {
    activeEntity,
    selectedEntityType,
    setSelectedEntityType,
    selectedActivity,
    setSelectedActivity,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    isAddModalOpen,
    setIsAddModalOpen,
    editingRule,
    setEditingRule,
    modifiedDefaultRuleIds,
    showAgentPanel,
    setShowAgentPanel,
    showReviewQueue,
    setShowReviewQueue,
    bossCategories,
    bossPending,
    lastCrawlAt,
    crawlStatus,
    bossApiOffline,
    isCrawlRunning: crawlStatus?.state === 'running',
    availableActivities,
    filteredRules,
    refreshBossData,
    handleStartCrawl,
    handleStopCrawl,
    handleReviewRule,
    handleApproveAll,
    handleDeleteRule,
    handleSaveRule,
    handleResetDefaultRule,
  }
}
