import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, ExternalLink, Plus } from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type { EntityType } from '../../types/company'
import {
  ACTIVITY_TYPES,
  DEFAULT_FISCAL_RULES,
  loadCustomFiscalRules,
  saveCustomFiscalRules,
  type FiscalRuleItem,
  type RuleStatus,
} from '../../data/fiscalRulesCatalog'
import { RuleFiltersBar } from './rules/RuleFiltersBar'
import { RuleCard } from './rules/RuleCard'
import { AddFiscalRuleModal } from './rules/AddFiscalRuleModal'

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
  const { activeEntity } = useCompany()
  const isDark = theme === 'dark'

  const [customRules, setCustomRules] =
    useState<FiscalRuleItem[]>(loadCustomFiscalRules)
  const [selectedEntityType, setSelectedEntityType] = useState<
    EntityType | 'ALL'
  >(activeEntity.type)
  const [selectedActivity, setSelectedActivity] = useState('Toutes activités')
  const [statusFilter, setStatusFilter] = useState<RuleStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  useEffect(() => {
    setSelectedEntityType(activeEntity.type)
  }, [activeEntity.id, activeEntity.type])

  useEffect(() => {
    saveCustomFiscalRules(customRules)
  }, [customRules])

  const allRules = useMemo(
    () => [...customRules, ...DEFAULT_FISCAL_RULES],
    [customRules]
  )

  const availableActivities = useMemo(() => {
    const set = new Set<string>(ACTIVITY_TYPES)
    for (const r of customRules) {
      for (const act of r.activityTypes) set.add(act)
    }
    return Array.from(set)
  }, [customRules])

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

      {/* Rules List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
        {filteredRules.length > 0 ? (
          filteredRules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              isDark={isDark}
              onDelete={(id) =>
                setCustomRules((prev) => prev.filter((r) => r.id !== id))
              }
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
              className="inline-flex items-center gap-1 hover:text-indigo-500 transition-colors"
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
