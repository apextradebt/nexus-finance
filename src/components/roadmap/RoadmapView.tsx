import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  FolderPlus,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { ProjectControlBar } from './ProjectControlBar'
import { ProjectContextBanner } from './ProjectContextBanner'
import { TaskRoadmapView } from './TaskRoadmapView'
import { GanttView } from './GanttView'
import { FilesView } from './FilesView'
import { NotesView } from './NotesView'
import { TaskDrawer } from './TaskDrawer'
import { NewTaskModal } from './modal/NewTaskModal'
import { NewProjectModal } from './modal/NewProjectModal'
import { MemberManageModal } from './modal/MemberManageModal'

interface RoadmapViewProps {
  theme?: 'light' | 'dark'
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({ theme = 'light' }) => {
  const {
    activeTab,
    activeProject,
    columns,
    activeProjectTasks,
    isLoadingProjects,
    apiError,
    refreshProjects,
    setIsNewProjectModalOpen,
    editingTask,
    setEditingTask,
    updateTask,
    deleteTask,
    tags,
    createTag,
    assignTagToTask,
    removeTagFromTask,
    teamMembers,
    toasts,
    dismissToast,
  } = useRoadmap()

  const isDark = theme === 'dark'

  return (
    <div className="relative flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-hidden space-y-4">
      {/* 1. Project Control Bar (Tabs + Project selector + Context +) */}
      <ProjectControlBar theme={theme} />

      {/* 2. Project Context Banner (Editable description + Team stack + Metrics) */}
      {activeProject && <ProjectContextBanner theme={theme} />}

      {/* 3. Central Views Area (Roadmap / Files / Notes or Loading/Empty states) */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden pt-1">
        {isLoadingProjects && !activeProject ? (
          <div
            className={`flex-1 rounded-3xl p-8 flex flex-col items-center justify-center border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/85 border-slate-700/60 text-slate-300'
                : 'bg-white/95 border-slate-100 text-slate-600 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
            }`}
          >
            <Loader2 size={28} className="animate-spin text-indigo-500 mb-3" />
            <p className="text-sm font-semibold">Chargement des projets Nextcloud...</p>
            <p className="text-xs text-slate-400 mt-1">
              Synchronisation avec Deck et WebDAV
            </p>
          </div>
        ) : !activeProject ? (
          <div
            className={`flex-1 rounded-3xl p-8 flex flex-col items-center justify-center text-center border backdrop-blur-md ${
              isDark
                ? 'bg-slate-900/85 border-slate-700/60 text-slate-200'
                : 'bg-white/95 border-slate-100 text-slate-800 shadow-[0_4px_24px_rgba(0,0,0,0.04)]'
            }`}
          >
            <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-3">
              <FolderPlus size={28} />
            </div>
            <h2 className="text-base font-bold">
              {apiError ? 'Connexion Nextcloud indisponible' : 'Aucun projet actif sur Nextcloud'}
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-md">
              {apiError
                ? apiError
                : 'Créez votre premier projet pour initialiser automatiquement son tableau Deck et son dossier WebDAV.'}
            </p>
            <div className="flex items-center gap-3 mt-5">
              {apiError && (
                <button
                  type="button"
                  onClick={() => void refreshProjects()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <RefreshCw size={13} />
                  <span>Réessayer</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black shadow-md cursor-pointer"
              >
                <FolderPlus size={14} />
                <span>Créer un projet</span>
              </button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'roadmap' && (
              <motion.div
                key="roadmap-tab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col min-h-0 min-w-0 w-full"
              >
                <TaskRoadmapView theme={theme} />
              </motion.div>
            )}

            {activeTab === 'gantt' && (
              <motion.div
                key="gantt-tab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col min-h-0 min-w-0 w-full"
              >
                <GanttView theme={theme} />
              </motion.div>
            )}

            {activeTab === 'files' && (
              <motion.div
                key="files-tab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col min-h-0 min-w-0 w-full"
              >
                <FilesView theme={theme} />
              </motion.div>
            )}

            {activeTab === 'notes' && (
              <motion.div
                key="notes-tab"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col min-h-0 min-w-0 w-full"
              >
                <NotesView theme={theme} />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Discreet Toast Notifications */}
      <div className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-medium border backdrop-blur-xl shadow-lg ${
                toast.type === 'error'
                  ? isDark
                    ? 'bg-rose-950/90 border-rose-800/80 text-rose-200'
                    : 'bg-rose-50/95 border-rose-200 text-rose-800'
                  : toast.type === 'success'
                  ? isDark
                    ? 'bg-slate-900/95 border-emerald-700/60 text-emerald-300'
                    : 'bg-white/95 border-emerald-200 text-emerald-800'
                  : isDark
                  ? 'bg-slate-900/95 border-slate-700 text-slate-200'
                  : 'bg-white/95 border-slate-200 text-slate-700'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle size={14} className="text-rose-500 flex-shrink-0" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              ) : (
                <Info size={14} className="text-indigo-500 flex-shrink-0" />
              )}
              <span className="max-w-sm truncate">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Fermer la notification"
              >
                <X size={13} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 4. Slide-over Task Edit Drawer */}
      <TaskDrawer
        task={editingTask}
        project={activeProject}
        columns={columns}
        allProjectTasks={activeProjectTasks}
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onSave={updateTask}
        onDelete={deleteTask}
        availableTags={tags}
        onCreateTag={createTag}
        onAssignTag={assignTagToTask}
        onRemoveTag={removeTagFromTask}
        teamMembers={teamMembers}
        theme={theme}
      />

      {/* 5. Modals */}
      <NewTaskModal theme={theme} />
      <NewProjectModal theme={theme} />
      <MemberManageModal theme={theme} />
    </div>
  )
}
