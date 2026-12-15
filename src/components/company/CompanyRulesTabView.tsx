import React from 'react'
import {
  BookOpen,
  Bot,
  ExternalLink,
  Inbox,
  Loader2,
  Plus,
} from 'lucide-react'
import { RuleFiltersBar } from './rules/RuleFiltersBar'
import { RuleCard } from './rules/RuleCard'
import { AddFiscalRuleModal } from './rules/AddFiscalRuleModal'
import { BossAgentPanel } from './rules/BossAgentPanel'
import { BossReviewQueue } from './rules/BossReviewQueue'
import { useCompanyRulesController } from './rules/useCompanyRulesController'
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
  const {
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
    isCrawlRunning,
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
  } = useCompanyRulesController()

  const isDark = theme === 'dark'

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
            onClick={() => {
              setEditingRule(null)
              setIsAddModalOpen(true)
            }}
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
              isModifiedDefault={modifiedDefaultRuleIds.has(rule.id)}
              onEdit={(r) => {
                setEditingRule(r)
                setIsAddModalOpen(true)
              }}
              onResetDefault={(r) => handleResetDefaultRule(r)}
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
          key={editingRule?.id ?? 'new'}
          isDark={isDark}
          initialEntityType={
            selectedEntityType === 'ALL' ? activeEntity.type : selectedEntityType
          }
          initialActivity={selectedActivity}
          availableActivities={availableActivities}
          editingRule={editingRule}
          onClose={() => {
            setIsAddModalOpen(false)
            setEditingRule(null)
          }}
          onCreate={handleSaveRule}
        />
      )}
    </div>
  )
}
