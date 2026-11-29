import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  ExternalLink,
  Filter,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useCompany } from '../../context/CompanyContext'
import type { EntityType } from '../../types/company'
import {
  ACTIVITY_TYPES,
  ALL_ENTITY_TYPES,
  DEFAULT_FISCAL_RULES,
  loadCustomFiscalRules,
  RULE_STATUS_META,
  saveCustomFiscalRules,
  type FiscalRuleItem,
  type RuleStatus,
} from '../../data/fiscalRulesCatalog'

interface CompanyRulesTabViewProps {
  theme?: 'light' | 'dark'
}

export const CompanyRulesTabView: React.FC<CompanyRulesTabViewProps> = ({
  theme = 'light',
}) => {
  const { activeEntity } = useCompany()
  const isDark = theme === 'dark'

  const [customRules, setCustomRules] = useState<FiscalRuleItem[]>(loadCustomFiscalRules)
  const [selectedEntityType, setSelectedEntityType] = useState<EntityType | 'ALL'>(
    activeEntity.type
  )
  const [selectedActivity, setSelectedActivity] = useState<string>('Toutes activités')
  const [statusFilter, setStatusFilter] = useState<RuleStatus | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // Add custom rule modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newStatus, setNewStatus] = useState<RuleStatus>('ok')
  const [newDescription, setNewDescription] = useState('')
  const [newEntityTypes, setNewEntityTypes] = useState<EntityType[]>([activeEntity.type])
  const [newActivity, setNewActivity] = useState<string>('Toutes activités')
  const [customActivityInput, setCustomActivityInput] = useState('')

  // Keep entity type filter synchronized when user switches company
  useEffect(() => {
    setSelectedEntityType(activeEntity.type)
    setNewEntityTypes([activeEntity.type])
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
        selectedEntityType === 'ALL' || rule.entityTypes.includes(selectedEntityType)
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

  const toggleNewEntityType = (type: EntityType) => {
    setNewEntityTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newDescription.trim() || newEntityTypes.length === 0) return

    const activityValue = customActivityInput.trim() || newActivity
    const created: FiscalRuleItem = {
      id: `custom-rule-${Date.now()}`,
      title: newTitle.trim(),
      status: newStatus,
      description: newDescription.trim(),
      entityTypes: newEntityTypes,
      activityTypes: [activityValue],
      isCustom: true,
    }
    setCustomRules((prev) => [created, ...prev])
    setNewTitle('')
    setNewDescription('')
    setCustomActivityInput('')
    setIsAddModalOpen(false)
  }

  const handleDeleteCustomRule = (id: string) => {
    setCustomRules((prev) => prev.filter((r) => r.id !== id))
  }

  const inputClass = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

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
              Les règles affichées et ajoutées sont filtrées par type d'entreprise et d'activité.
            </p>
          </div>
        </div>

        <button
          id="company-add-fiscal-rule-btn"
          type="button"
          onClick={() => {
            setNewEntityTypes([
              selectedEntityType === 'ALL' ? activeEntity.type : selectedEntityType,
            ])
            setNewActivity(selectedActivity)
            setIsAddModalOpen(true)
          }}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black transition shadow-md cursor-pointer"
        >
          <Plus size={14} />
          <span>Ajouter une règle</span>
        </button>
      </div>

      {/* Filters bar */}
      <div className="py-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une règle (PFU, IS, SCI, IK, TVA...)"
              className={`w-full pl-9 pr-4 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />
          </div>

          {/* Activity selector */}
          <div className="flex items-center gap-2">
            <Filter size={13} className="text-slate-400 shrink-0" />
            <select
              aria-label="Filtrer par activité"
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value)}
              className={`px-3 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              {availableActivities.map((act) => (
                <option key={act} value={act}>
                  Activité : {act}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RuleStatus | 'ALL')}
              className={`px-3 py-2 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="ALL">Tous statuts</option>
              <option value="ok">Légal</option>
              <option value="cond">Sous conditions</option>
              <option value="no">Interdit</option>
              <option value="later">Plus tard</option>
            </select>
          </div>
        </div>

        {/* Entity Type Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedEntityType('ALL')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
              selectedEntityType === 'ALL'
                ? 'bg-[#111827] text-white dark:bg-white dark:text-slate-900'
                : isDark
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Toutes structures
          </button>
          {ALL_ENTITY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedEntityType(type)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                selectedEntityType === type
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {type}
              {type === activeEntity.type ? ' •' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Rules List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
        {filteredRules.length > 0 ? (
          filteredRules.map((rule) => {
            const meta = RULE_STATUS_META[rule.status]
            return (
              <motion.div
                key={rule.id}
                layout
                className={`p-4 rounded-2xl border transition ${
                  isDark
                    ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-800/90'
                    : 'bg-white border-slate-100 hover:border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xs font-bold">{rule.title}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        isDark ? meta.darkClass : meta.lightClass
                      }`}
                    >
                      {meta.label}
                    </span>
                    {rule.isCustom && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/15 text-purple-500">
                        Personnalisée
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {rule.entityTypes.map((et) => (
                      <span
                        key={et}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-medium ${
                          isDark
                            ? 'bg-slate-700/80 text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {et}
                      </span>
                    ))}
                    {rule.activityTypes
                      .filter((a) => a !== 'Toutes activités')
                      .map((act) => (
                        <span
                          key={act}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-sky-500/10 text-sky-500"
                        >
                          {act}
                        </span>
                      ))}
                    {rule.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomRule(rule.id)}
                        title="Supprimer cette règle"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {rule.description}
                </p>
              </motion.div>
            )
          })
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
          Barèmes de référence 2026 — à valider avec un expert-comptable avant décision.
        </span>
        <div className="flex items-center gap-3">
          {[
            ['BOFiP', 'https://bofip.impots.gouv.fr'],
            ['BOSS', 'https://boss.gouv.fr'],
            ['Facturation électronique', 'https://www.impots.gouv.fr/professionnel/facturation-electronique'],
            ['Légifrance', 'https://www.legifrance.gouv.fr'],
          ].map(([label, href]) => (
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

      {/* Add Rule Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
          <form
            onSubmit={handleCreateRule}
            className={`w-full max-w-lg rounded-[32px] p-6 shadow-2xl border space-y-4 ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold">Nouvelle règle par type d'entreprise / d'activité</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Titre de la règle *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex : Plafond TVA franchise en base"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Statut
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as RuleStatus)}
                    className={inputClass}
                  >
                    <option value="ok">Légal</option>
                    <option value="cond">Sous conditions</option>
                    <option value="no">Interdit</option>
                    <option value="later">Plus tard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Type d'activité
                  </label>
                  <select
                    value={newActivity}
                    onChange={(e) => setNewActivity(e.target.value)}
                    className={inputClass}
                  >
                    {availableActivities.map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Ou saisir une nouvelle activité (optionnel)
                </label>
                <input
                  type="text"
                  value={customActivityInput}
                  onChange={(e) => setCustomActivityInput(e.target.value)}
                  placeholder="Ex : E-commerce, Restauration..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                  Types d'entreprise concernés *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_ENTITY_TYPES.map((type) => {
                    const checked = newEntityTypes.includes(type)
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleNewEntityType(type)}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : isDark
                              ? 'bg-slate-800 border-slate-700 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        {type}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Détail de la règle *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Décrivez la règle, le plafond ou les conditions applicables..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={newEntityTypes.length === 0}
                className="px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black disabled:opacity-50 cursor-pointer"
              >
                Enregistrer la règle
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
