import type React from 'react'
import { useState } from 'react'
import { X } from 'lucide-react'
import type { EntityType } from '../../../types/company'
import {
  ALL_ENTITY_TYPES,
  type FiscalRuleItem,
  type RuleStatus,
} from '../../../data/fiscalRulesCatalog'
import {
  RuleEngineParamsSection,
  buildEngineDraftFromRule,
  serializeEngineDraft,
} from './RuleEngineParamsSection'

interface AddFiscalRuleModalProps {
  isDark: boolean
  initialEntityType: EntityType
  initialActivity: string
  availableActivities: string[]
  editingRule?: FiscalRuleItem | null
  onClose: () => void
  onCreate: (rule: FiscalRuleItem) => void
}

export function AddFiscalRuleModal({
  isDark,
  initialEntityType,
  initialActivity,
  availableActivities,
  editingRule = null,
  onClose,
  onCreate,
}: AddFiscalRuleModalProps) {
  const [title, setTitle] = useState(editingRule?.title ?? '')
  const [status, setStatus] = useState<RuleStatus>(editingRule?.status ?? 'ok')
  const [description, setDescription] = useState(editingRule?.description ?? '')
  const [entityTypes, setEntityTypes] = useState<EntityType[]>(
    editingRule?.entityTypes?.length ? [...editingRule.entityTypes] : [initialEntityType],
  )
  const initialAct = editingRule?.activityTypes?.[0] ?? initialActivity
  const [activity, setActivity] = useState(
    availableActivities.includes(initialAct) ? initialAct : initialActivity,
  )
  const [customActivity, setCustomActivity] = useState(
    editingRule?.activityTypes?.[0] &&
      !availableActivities.includes(editingRule.activityTypes[0])
      ? editingRule.activityTypes[0]
      : '',
  )
  const [sourceLabel, setSourceLabel] = useState(editingRule?.sourceLabel ?? '')
  const [sourceUrl, setSourceUrl] = useState(editingRule?.sourceUrl ?? '')
  const [validUntil, setValidUntil] = useState(editingRule?.validUntil ?? '')
  const [engineDraft, setEngineDraft] = useState(() =>
    buildEngineDraftFromRule(editingRule ?? undefined),
  )

  const inputClass = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

  const toggleEntityType = (type: EntityType) => {
    setEntityTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !description.trim() || entityTypes.length === 0) return

    const engineFields = serializeEngineDraft(engineDraft)
    onCreate({
      ...(editingRule ?? {}),
      id: editingRule?.id ?? `custom-rule-${Date.now()}`,
      title: title.trim(),
      status,
      description: description.trim(),
      entityTypes,
      activityTypes: [customActivity.trim() || activity],
      sourceLabel: sourceLabel.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      validUntil: validUntil || undefined,
      isCustom: editingRule ? editingRule.isCustom : true,
      validationStatus: undefined,
      ...engineFields,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[32px] p-6 shadow-2xl border overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold">
            {editingRule
              ? 'Modifier la règle fiscale'
              : "Nouvelle règle par type d'entreprise / d'activité"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="py-4 space-y-3 overflow-y-auto custom-scrollbar pr-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Titre de la règle *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
                value={status}
                onChange={(e) => setStatus(e.target.value as RuleStatus)}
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
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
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
              value={customActivity}
              onChange={(e) => setCustomActivity(e.target.value)}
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
                const checked = entityTypes.includes(type)
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleEntityType(type)}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Nom de la source
              </label>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="Ex : BOFiP — CGI art. 293 B"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Valide jusqu'au (optionnel)
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Lien vers la source (URL)
            </label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://bofip.impots.gouv.fr/..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Détail de la règle *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez la règle, le plafond ou les conditions applicables..."
              className={inputClass}
            />
          </div>

          <RuleEngineParamsSection
            isDark={isDark}
            inputClass={inputClass}
            draft={engineDraft}
            onChange={setEngineDraft}
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={entityTypes.length === 0}
            className="px-5 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-black disabled:opacity-50 cursor-pointer"
          >
            Enregistrer la règle
          </button>
        </div>
      </form>
    </div>
  )
}
