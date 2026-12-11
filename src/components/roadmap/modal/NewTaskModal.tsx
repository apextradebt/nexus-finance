import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle2 } from 'lucide-react'
import { useRoadmap } from '../../../context/RoadmapContext'
import type { TimelineColumnId } from '../../../types/roadmap'

const FALLBACK_OPTIONS: Array<{ key: string; id: TimelineColumnId; stackId: number; title: string }> = [
  { key: 'unplanned', id: 'unplanned', stackId: 0, title: 'À planifier' },
  { key: 'this_week', id: 'this_week', stackId: 0, title: 'Cette semaine' },
  { key: 'next_week', id: 'next_week', stackId: 0, title: 'Semaine prochaine' },
  { key: 'this_month', id: 'this_month', stackId: 0, title: 'Ce mois-ci' },
  { key: 'done', id: 'done', stackId: 0, title: 'Terminé' },
]

interface NewTaskModalProps {
  theme?: 'light' | 'dark'
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  theme = 'light',
}) => {
  const {
    isNewTaskModalOpen,
    setIsNewTaskModalOpen,
    columns,
    createTask,
    setEditingTask,
  } = useRoadmap()

  const columnOptions = useMemo(() => {
    if (columns.length === 0) return FALLBACK_OPTIONS
    return columns.map((col) => ({
      key: col.stackId > 0 ? String(col.stackId) : col.id,
      id: col.id,
      stackId: col.stackId,
      title: col.title,
    }))
  }, [columns])

  const [title, setTitle] = useState('')
  const [selectedKey, setSelectedKey] = useState<string>('')
  const [dueDate, setDueDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDark = theme === 'dark'

  if (!isNewTaskModalOpen) return null

  const activeOption =
    columnOptions.find((o) => o.key === selectedKey) ?? columnOptions[0]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || isSubmitting || !activeOption) return
    setIsSubmitting(true)
    const created = await createTask(
      title.trim(),
      activeOption.id,
      '',
      dueDate,
      [],
      [],
      activeOption.stackId || undefined
    )
    setIsSubmitting(false)
    if (created) {
      setTitle('')
      setDueDate('')
      setIsNewTaskModalOpen(false)
      setEditingTask(created) // open detailed drawer
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={`w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 size={17} className="text-emerald-500" />
              <span>Ajouter une tâche</span>
            </h2>
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="py-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Titre de la tâche *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Rédiger cahier des charges..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Timeline
                </label>
                <select
                  value={activeOption?.key ?? ''}
                  onChange={(e) => setSelectedKey(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  {columnOptions.map((col) => (
                    <option key={col.key} value={col.key}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Échéance
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNewTaskModalOpen(false)}
                className="px-4 py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={!title.trim() || isSubmitting}
                className="px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 shadow-md cursor-pointer"
              >
                {isSubmitting ? 'Création...' : 'Créer et éditer'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
