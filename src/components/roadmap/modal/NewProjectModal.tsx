import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, FolderPlus, Building2, Link2, Euro } from 'lucide-react'
import { useRoadmap } from '../../../context/RoadmapContext'
import { useCompany } from '../../../context/CompanyContext'
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_META,
  type ProjectCategory,
} from '../../../types/roadmap'

interface NewProjectModalProps {
  theme?: 'light' | 'dark'
}

function inferCategoryForCompany(name: string, type: string): ProjectCategory {
  const hay = `${name} ${type}`.toLowerCase()
  if (hay.includes('sci') || hay.includes('immo')) return 'immobilier'
  if (hay.includes('horlo') || hay.includes('montre')) return 'horlogerie'
  if (hay.includes('machine') || hay.includes('industr') || hay.includes('atelier')) return 'machines'
  if (hay.includes('info') || hay.includes('tech') || hay.includes('dev')) return 'informatique'
  if (hay.includes('holding') || hay.includes('financ')) return 'finance'
  return 'autre'
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  theme = 'light',
}) => {
  const { isNewProjectModalOpen, setIsNewProjectModalOpen, createProject } =
    useRoadmap()
  const { entities } = useCompany()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState('6366F1')
  const [membersInput, setMembersInput] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [category, setCategory] = useState<ProjectCategory>('informatique')
  const [categoryTouched, setCategoryTouched] = useState(false)
  const [externalUrl, setExternalUrl] = useState('')
  const [budgetInput, setBudgetInput] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDark = theme === 'dark'

  if (!isNewProjectModalOpen) return null

  const effectiveCompanyId = companyId || entities[0]?.id || ''
  const selectedCompany = entities.find((e) => e.id === effectiveCompanyId)
  const effectiveCategory: ProjectCategory =
    !categoryTouched && selectedCompany
      ? inferCategoryForCompany(selectedCompany.name, selectedCompany.type)
      : category
  const catMeta = PROJECT_CATEGORY_META[effectiveCategory]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isSubmitting) return
    if (entities.length > 0 && !effectiveCompanyId) return

    setIsSubmitting(true)
    const members = membersInput
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean)
    const parsedBudget = budgetInput.trim()
      ? Number(budgetInput.replace(',', '.'))
      : undefined

    const created = await createProject(
      name.trim(),
      description.trim(),
      color,
      members.length > 0 ? members : undefined,
      effectiveCompanyId || undefined,
      {
        category: effectiveCategory,
        externalUrl: externalUrl.trim() || undefined,
        budget:
          parsedBudget !== undefined && Number.isFinite(parsedBudget) && parsedBudget >= 0
            ? parsedBudget
            : undefined,
      }
    )
    setIsSubmitting(false)

    if (created) {
      setName('')
      setDescription('')
      setMembersInput('')
      setCompanyId('')
      setCategory('informatique')
      setCategoryTouched(false)
      setExternalUrl('')
      setBudgetInput('')
      setIsNewProjectModalOpen(false)
    }
  }

  const inputCls = `w-full px-3.5 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={`w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-2xl border backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <FolderPlus size={18} />
              </div>
              <h2 className="text-sm font-bold">Créer un nouveau projet</h2>
            </div>
            <button
              type="button"
              onClick={() => setIsNewProjectModalOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="py-4 space-y-4">
            {/* Entreprise obligatoire */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                <Building2 size={12} className="text-indigo-500" />
                Entreprise rattachée *
              </label>
              {entities.length > 0 ? (
                <select
                  required
                  value={effectiveCompanyId}
                  onChange={(e) => {
                    setCompanyId(e.target.value)
                    setCategoryTouched(false)
                  }}
                  className={inputCls}
                >
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ent.type})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
                  Aucune entreprise attribuée à votre compte. Contactez un administrateur.
                </p>
              )}
            </div>

            {/* Type / Catégorie de projet */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Type de projet
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_CATEGORIES.map((cat) => {
                  const selected = effectiveCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat)
                        setCategoryTouched(true)
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : isDark
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {PROJECT_CATEGORY_META[cat].label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Nom du projet *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  effectiveCategory === 'immobilier'
                    ? 'Ex: Immeuble de rapport Lyon 7e'
                    : effectiveCategory === 'horlogerie'
                      ? 'Ex: Achat / Révision Rolex Datejust'
                      : effectiveCategory === 'machines'
                        ? 'Ex: Acquisition fraiseuse CNC'
                        : 'Ex: Refonte Système ERP V2'
                }
                className={inputCls}
                autoFocus
              />
            </div>

            {/* Lien annonce / référence + Budget */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  <Link2 size={12} />
                  {catMeta.linkLabel}
                </label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder={catMeta.linkPlaceholder}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  <Euro size={12} />
                  Budget (€)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder="Ex: 15000"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Objectifs, caractéristiques, notes de négociation ou périmètre..."
                className={`${inputCls} resize-none`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Couleur Deck
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={`#${color.replace(/^#/, '')}`}
                    onChange={(e) =>
                      setColor(e.target.value.replace(/^#/, '').toUpperCase())
                    }
                    className="w-9 h-8 rounded-lg border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-400">
                    #{color.replace(/^#/, '')}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Membres Nextcloud (optionnel)
                </label>
                <input
                  type="text"
                  value={membersInput}
                  onChange={(e) => setMembersInput(e.target.value)}
                  placeholder="alice, bob"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (entities.length > 0 && !effectiveCompanyId)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 shadow-sm cursor-pointer"
              >
                {isSubmitting ? 'Création...' : 'Créer le projet'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
