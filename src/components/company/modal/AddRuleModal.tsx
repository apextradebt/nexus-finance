import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Scale } from 'lucide-react'
import { useCompany } from '../../../context/CompanyContext'

interface AddRuleModalProps {
  theme?: 'light' | 'dark'
}

export const AddRuleModal: React.FC<AddRuleModalProps> = ({ theme = 'light' }) => {
  const { isNewRuleModalOpen, setIsNewRuleModalOpen, addRule, activeEntity } = useCompany()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<'legal' | 'custom'>('custom')
  const [type, setType] = useState('Convention intra-groupe')
  const [value, setValue] = useState('10%')
  const [description, setDescription] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDark = theme === 'dark'

  if (!isNewRuleModalOpen || !activeEntity) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || isSubmitting) return
    setIsSubmitting(true)
    const created = await addRule(
      title.trim(),
      category,
      type.trim(),
      value.trim(),
      description.trim()
    )
    setIsSubmitting(false)
    if (created) {
      setTitle('')
      setDescription('')
      setIsNewRuleModalOpen(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={`w-full max-w-md rounded-[36px] p-6 sm:p-8 shadow-2xl border backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Scale size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold">Ajouter une règle</h2>
                <p className="text-[11px] text-slate-400">Pour {activeEntity.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsNewRuleModalOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="py-4 space-y-4">
            {/* Category toggle */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Type de règle
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCategory('legal')}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer ${
                    category === 'legal'
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-900 dark:bg-indigo-950/80 dark:border-indigo-700 dark:text-indigo-200 font-semibold shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  Règle Légale (Fiscale)
                </button>
                <button
                  type="button"
                  onClick={() => setCategory('custom')}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer ${
                    category === 'custom'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/80 dark:border-emerald-700 dark:text-emerald-200 font-semibold shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  Règle Personnalisée
                </button>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Intitulé de la règle *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Seuil de distribution dividendes"
                className={`w-full px-3.5 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Type / Domaine
                </label>
                <input
                  type="text"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  placeholder="Ex: Trésorerie, Fiscal"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Valeur / Pourcentage
                </label>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="Ex: 15% ou 20 000 €"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Description / Condition d'application
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Préciser les modalités et impacts financiers..."
                className={`w-full p-2.5 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewRuleModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={!title.trim() || isSubmitting}
                className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 shadow-md cursor-pointer"
              >
                {isSubmitting ? 'Enregistrement...' : 'Enregistrer la règle'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
