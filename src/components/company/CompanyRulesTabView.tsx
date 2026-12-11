import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  Bot,
  ExternalLink,
  Inbox,
  Loader2,
  Plus,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type { EntityType } from '../../types/company'
import {
  ACTIVITY_TYPES,
  DEFAULT_FISCAL_RULES,
  loadCustomFiscalRules,
  loadHiddenDefaultRuleIds,
  saveCustomFiscalRules,
  saveHiddenDefaultRuleIds,
  type FiscalRuleItem,
  type RuleStatus,
} from '../../data/fiscalRulesCatalog'
import {
  FALLBACK_BOSS_CATEGORIES,
  legalWatchApi,
  loadCachedBossRules,
  saveCachedBossRules,
  type BossCategory,
  type BossExtractedRule,
  type CrawlJobStatus,
  type CrawlMode,
} from '../../services/legalWatchApi'
import { API_URL_CHANGED_EVENT } from '../../services/apiConfig'
import { RuleFiltersBar } from './rules/RuleFiltersBar'
import { RuleCard } from './rules/RuleCard'
import { AddFiscalRuleModal } from './rules/AddFiscalRuleModal'
import { BossAgentPanel } from './rules/BossAgentPanel'
import { BossReviewQueue } from './rules/BossReviewQueue'
import { openExternalUrl } from '../../utils/openExternalUrl'

interface CompanyRulesTabViewProps {
  theme?: 'light' | 'dark'
}

const REFERENCE_SOURCES = [
  ['BOFiP', 'https://bofip.impots.gouv.fr'],
  ['BOSS', 'https://boss.gouv.fr'],
  [
    'Facturation électronique',
    'https://www.impots.gouv.fr/professionnel/facturation-electronique',
  ],
  ['Légifrance', 'https://www.legifrance.gouv.fr'],
] as const

export const CompanyRulesTabView: React.FC<CompanyRulesTabViewProps> = ({
  theme = 'light',
}) => {
  const { activeEntity, pushToast } = useCompany()
  const isDark = theme === 'dark'

  const [customRules, setCustomRules] =
    useState<FiscalRuleItem[]>(loadCustomFiscalRules)
  const [hiddenDefaultIds, setHiddenDefaultIds] = useState<string[]>(
    loadHiddenDefaultRuleIds
  )
  const [selectedEntityType, setSelectedEntityType] = useState<
    EntityType | 'ALL'
  >(activeEntity?.type ?? 'ALL')
  const [selectedActivity, setSelectedActivity] = useState('Toutes activités')
  const [statusFilter, setStatusFilter] = useState<RuleStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  // Veille légale (API officielle Légifrance PISTE) state
  const [showAgentPanel, setShowAgentPanel] = useState(false)
  const [showReviewQueue, setShowReviewQueue] = useState(false)
  const [bossCategories, setBossCategories] = useState<BossCategory[]>(
    FALLBACK_BOSS_CATEGORIES
  )
  const [bossApproved, setBossApproved] = useState<BossExtractedRule[]>(
    () => loadCachedBossRules().approved
  )
  const [bossPending, setBossPending] = useState<BossExtractedRule[]>(
    () => loadCachedBossRules().pending
  )
  const [lastCrawlAt, setLastCrawlAt] = useState<string | null>(
    () => loadCachedBossRules().lastCrawlAt
  )
  const [crawlStatus, setCrawlStatus] = useState<CrawlJobStatus | null>(null)
  const [bossApiOffline, setBossApiOffline] = useState(false)

  useEffect(() => {
    if (activeEntity) {
      setSelectedEntityType(activeEntity.type)
    }
  }, [activeEntity])

  useEffect(() => {
    saveCustomFiscalRules(customRules)
  }, [customRules])

  useEffect(() => {
    saveHiddenDefaultRuleIds(hiddenDefaultIds)
  }, [hiddenDefaultIds])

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

  // Poll crawl status every 2s while running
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
    customQuery?: string
  ) => {
    try {
      const existingHints = [...customRules, ...DEFAULT_FISCAL_RULES].map(
        (r) => ({
          id: r.id,
          title: r.title,
          sourceUrl: r.sourceUrl,
        })
      )
      const next = await legalWatchApi.startCrawl(
        categoryIds,
        maxPages,
        mode,
        existingHints,
        customQuery
      )
      setCrawlStatus(next)
      setBossApiOffline(false)
      pushToast(
        'info',
        'Interrogation de l’API Légifrance (PISTE) lancée...'
      )
    } catch {
      setBossApiOffline(true)
      pushToast(
        'error',
        "Impossible de joindre ERP-API pour lancer la veille Légifrance"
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
    reviewStatus: 'approved' | 'rejected'
  ) => {
    try {
      await legalWatchApi.reviewRule(id, reviewStatus)
      await refreshBossData()
      pushToast(
        'success',
        reviewStatus === 'approved'
          ? 'Règle BOSS validée et ajoutée au catalogue'
          : 'Règle BOSS ignorée'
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
    [bossApproved]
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
          `Supprimée localement, mais ERP-API est inaccessible pour "${rule.title}"`
        )
      }
      return
    }

    if (rule.isCustom) {
      setCustomRules((prev) => prev.filter((r) => r.id !== rule.id))
      pushToast('info', `Règle "${rule.title}" supprimée`)
      return
    }

    setHiddenDefaultIds((prev) =>
      prev.includes(rule.id) ? prev : [...prev, rule.id]
    )
    pushToast('info', `Règle "${rule.title}" masquée et enregistrée`)
  }

  const allRules = useMemo(
    () => [
      ...customRules,
      ...bossAsCatalogItems,
      ...DEFAULT_FISCAL_RULES.filter((r) => !hiddenDefaultIds.includes(r.id)),
    ],
    [customRules, bossAsCatalogItems, hiddenDefaultIds]
  )

  const availableActivities = useMemo(() => {
    const set = new Set<string>(ACTIVITY_TYPES)
    for (const r of [...customRules, ...bossAsCatalogItems]) {
      for (const act of r.activityTypes) set.add(act)
    }
    return Array.from(set)
  }, [customRules, bossAsCatalogItems])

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
      const matchesStatus =
        statusFilter === 'ALL' || rule.status === statusFilter
      const matchesSearch =
        !q ||
        rule.title.toLowerCase().includes(q) ||
        rule.description.toLowerCase().includes(q)
      return matchesEntity && matchesActivity && matchesStatus && matchesSearch
    })
  }, [allRules, selectedEntityType, selectedActivity, statusFilter, searchQuery])

  const isCrawlRunning = crawlStatus?.state === 'running'

  if (!activeEntity) return null

  return (
    <div
      className={`flex-1 rounded-3xl p-6 transition-all duration-300 backdrop-blur-md flex flex-col border overflow-hidden ${
        isDark
          ? 'bg-slate-900/85 border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-white'
          : 'bg-white/95 border-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.04)] text-slate-900'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
            <BookOpen size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold">
              Règles & Limites fiscales — {activeEntity.name} ({activeEntity.type})
            </h2>
            <p className="text-xs text-slate-400">
              Les règles affichées et ajoutées sont filtrées par type
              d'entreprise et d'activité.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAgentPanel((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
              showAgentPanel || isCrawlRunning
                ? 'bg-indigo-600 text-white border-indigo-600'
                : isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isCrawlRunning ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Bot size={14} />
            )}
            <span>API Légifrance</span>
          </button>

          <button
            type="button"
            onClick={() => setShowReviewQueue((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
              showReviewQueue
                ? 'bg-amber-500 text-white border-amber-500'
                : bossPending.length > 0
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
                  : isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Inbox size={14} />
            <span>À valider ({bossPending.length})</span>
          </button>

          <button
            id="company-add-fiscal-rule-btn"
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition shadow-md cursor-pointer"
          >
            <Plus size={14} />
            <span>Ajouter une règle</span>
          </button>
        </div>
      </div>

      <RuleFiltersBar
        isDark={isDark}
        activeEntityType={activeEntity.type}
        searchQuery={searchQuery}
        selectedEntityType={selectedEntityType}
        selectedActivity={selectedActivity}
        statusFilter={statusFilter}
        availableActivities={availableActivities}
        onSearchChange={setSearchQuery}
        onEntityTypeChange={setSelectedEntityType}
        onActivityChange={setSelectedActivity}
        onStatusChange={setStatusFilter}
      />

      {showAgentPanel && (
        <BossAgentPanel
          isDark={isDark}
          categories={bossCategories}
          status={crawlStatus}
          lastCrawlAt={lastCrawlAt}
          apiOffline={bossApiOffline}
          onRetryConnection={refreshBossData}
          onStartCrawl={handleStartCrawl}
          onStopCrawl={handleStopCrawl}
        />
      )}

      {showReviewQueue && (
        <BossReviewQueue
          isDark={isDark}
          pendingRules={bossPending}
          onApprove={(id) => handleReviewRule(id, 'approved')}
          onReject={(id) => handleReviewRule(id, 'rejected')}
          onApproveAll={handleApproveAll}
        />
      )}

      {/* Rules List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
        {filteredRules.length > 0 ? (
          filteredRules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              isDark={isDark}
              onDelete={(r) => void handleDeleteRule(r)}
            />
          ))
        ) : (
          <div className="h-48 flex flex-col items-center justify-center text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <p className="text-xs font-semibold text-slate-500">
              Aucune règle ne correspond à ces filtres.
            </p>
          </div>
        )}
      </div>

      {/* Sources footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Barèmes de référence 2026 — à valider avec un expert-comptable avant
          décision.
        </span>
        <div className="flex items-center gap-3">
          {REFERENCE_SOURCES.map(([label, href]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault()
                void openExternalUrl(href)
              }}
              className="inline-flex items-center gap-1 hover:text-indigo-500 transition-colors cursor-pointer"
            >
              <span>{label}</span>
              <ExternalLink size={10} />
            </a>
          ))}
        </div>
      </div>

      {isAddModalOpen && (
        <AddFiscalRuleModal
          isDark={isDark}
          initialEntityType={
            selectedEntityType === 'ALL' ? activeEntity.type : selectedEntityType
          }
          initialActivity={selectedActivity}
          availableActivities={availableActivities}
          onClose={() => setIsAddModalOpen(false)}
          onCreate={(rule) => setCustomRules((prev) => [rule, ...prev])}
        />
      )}
    </div>
  )
}
