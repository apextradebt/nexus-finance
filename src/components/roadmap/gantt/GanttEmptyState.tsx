import React from 'react'
import { Loader2, Plus, Sparkles } from 'lucide-react'

interface GanttEmptyStateProps {
  isDark: boolean
  isLoading: boolean
  isSeedingDemo: boolean
  onNewTask: () => void
  onGenerateSample: () => void
}

export const GanttEmptyState: React.FC<GanttEmptyStateProps> = ({
  isDark,
  isLoading,
  isSeedingDemo,
  onNewTask,
  onGenerateSample,
}) => {
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-10 text-slate-400">
        <Loader2 size={26} className="animate-spin text-indigo-500 mb-2" />
        <p className="text-xs font-medium">
          Synchronisation des tâches Nextcloud pour le diagramme de Gantt...
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-3">
        <Sparkles size={26} />
      </div>
      <h3 className="text-sm font-bold">
        Aucune tâche dans ce projet pour l&apos;instant
      </h3>
      <p className="text-xs text-slate-400 mt-1 max-w-md">
        Le diagramme de Gantt est directement lié aux tâches de l&apos;onglet
        Task Roadmap (Nextcloud). Ajoutez une tâche ou générez un planning
        type de 7 tâches pour démarrer.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#111827] text-white hover:bg-black shadow-md cursor-pointer"
        >
          <Plus size={14} />
          Nouvelle tâche
        </button>
        <button
          type="button"
          disabled={isSeedingDemo}
          onClick={onGenerateSample}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
            isDark
              ? 'border-indigo-700 text-indigo-300 hover:bg-indigo-950/50'
              : 'border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70'
          }`}
        >
          {isSeedingDemo ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Sparkles size={13} />
          )}
          Générer un planning type (7 tâches Nextcloud)
        </button>
      </div>
    </div>
  )
}
