import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle2 } from 'lucide-react'
import { useRoadmap } from '../../../context/RoadmapContext'
import type { TimelineColumnId } from '../../../types/roadmap'

interface NewTaskModalProps {
  theme?: 'light' | 'dark'
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  theme = 'light',
}) => {
  const { isNewTaskModalOpen, setIsNewTaskModalOpen, createTask, setEditingTask } =
    useRoadmap()

  const [title, setTitle] = useState('')
  const [columnId, setColumnId] = useState<TimelineColumnId>('this_week')
  const [dueDate, setDueDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isDark = theme === 'dark'

  if (!isNewTaskModalOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || isSubmitting) return
    setIsSubmitting(true)
    const created = await createTask(title.trim(), columnId, '', dueDate)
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
                  value={columnId}
                  onChange={(e) =>
                    setColumnId(e.target.value as TimelineColumnId)
                  }
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <option value="unplanned">À planifier</option>
                  <option value="this_week">Cette semaine</option>
                  <option value="next_week">Semaine prochaine</option>
                  <option value="this_month">Ce mois-ci</option>
                  <option value="done">Terminé</option>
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
