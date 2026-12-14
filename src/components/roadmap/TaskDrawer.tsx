import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Trash2 } from 'lucide-react'
import type {
  Task,
  TimelineColumnId,
  RoadmapColumnMeta,
  Tag,
  TeamMember,
  PastelColor,
  Project,
} from '../../types/roadmap'
import { ConfirmDialog } from '../common/ConfirmDialog'
import {
  TaskAssigneesSection,
  TaskDependenciesSection,
  TaskPlanningSection,
  TaskSubtasksSection,
  TaskTagsSection,
  useTaskDrawerState,
} from './task-drawer'

interface TaskDrawerProps {
  task: Task | null
  project?: Project | null
  columns?: RoadmapColumnMeta[]
  allProjectTasks?: Task[]
  isOpen: boolean
  onClose: () => void
  onSave: (updatedTask: Task) => Promise<void> | void
  onDelete: (taskId: string) => Promise<void> | void
  availableTags: Tag[]
  onCreateTag: (name: string, color: PastelColor) => Promise<Tag | null>
  onAssignTag?: (taskId: string, tagId: string) => Promise<void>
  onRemoveTag?: (taskId: string, tagId: string) => Promise<void>
  teamMembers: TeamMember[]
  theme?: 'light' | 'dark'
}

const COLUMNS: { id: TimelineColumnId; label: string }[] = [
  { id: 'unplanned', label: 'À planifier' },
  { id: 'this_week', label: 'Cette semaine' },
  { id: 'next_week', label: 'Semaine prochaine' },
  { id: 'this_month', label: 'Ce mois-ci' },
  { id: 'done', label: 'Terminé' },
]

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  project = null,
  columns = [],
  allProjectTasks = [],
  isOpen,
  onClose,
  onSave,
  onDelete,
  availableTags,
  onCreateTag,
  onAssignTag,
  onRemoveTag,
  teamMembers,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  const state = useTaskDrawerState({
    task,
    project,
    columns,
    isOpen,
    onClose,
    onSave,
    onDelete,
    onCreateTag,
    onAssignTag,
    onRemoveTag,
    teamMembers,
  })

  if (!isOpen || !task) return null

  const inputCls = `w-full px-3.5 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
        />

        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className={`relative w-full max-w-2xl h-full flex flex-col shadow-2xl p-6 sm:p-7 overflow-y-auto border-l rounded-l-[32px] backdrop-blur-xl ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/70 text-slate-100 shadow-[0_0_60px_rgba(0,0,0,0.8)]'
              : 'bg-white/95 border-slate-200 text-slate-800 shadow-[0_0_60px_rgba(0,0,0,0.15)]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Modifier la tâche
              </span>
              {project && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Projet : <span className="font-semibold">{project.name}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => state.setIsDeleteConfirmOpen(true)}
                title="Supprimer la tâche"
                className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 py-5 space-y-6 overflow-y-auto pr-1 custom-scrollbar">
            {/* Titre & Statut */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Titre *
                </label>
                <input
                  type="text"
                  value={state.title}
                  onChange={(e) => state.setTitle(e.target.value)}
                  placeholder="Nom de la tâche"
                  className={`${inputCls} text-sm font-semibold`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Statut / Colonne
                </label>
                <select
                  value={
                    columns.length > 0
                      ? String(
                          state.stackId ||
                            columns.find((c) => c.id === state.columnId)?.stackId ||
                            columns[0]?.stackId ||
                            state.columnId,
                        )
                      : state.columnId
                  }
                  onChange={(e) => state.handleColumnChange(e.target.value)}
                  className={`${inputCls} cursor-pointer`}
                >
                  {columns.length > 0
                    ? columns.map((col) => {
                        const val = col.stackId > 0 ? String(col.stackId) : col.id
                        return (
                          <option key={val} value={val}>
                            {col.title}
                          </option>
                        )
                      })
                    : COLUMNS.map((col) => (
                        <option key={col.id} value={col.id}>
                          {col.label}
                        </option>
                      ))}
                </select>
              </div>
            </div>

            <TaskPlanningSection
              startDate={state.startDate}
              endDate={state.endDate}
              estimatedHours={state.estimatedHours}
              durationDays={state.durationDays}
              hasDateOrderError={state.hasDateOrderError}
              onStartDateChange={state.handleStartDateChange}
              onEndDateChange={state.setEndDate}
              onEstimatedHoursChange={state.setEstimatedHours}
              isDark={isDark}
              inputCls={inputCls}
            />

            <TaskDependenciesSection
              taskId={task.id}
              startDate={state.startDate}
              allProjectTasks={allProjectTasks}
              dependencies={state.dependencies}
              onAdd={state.handleAddDependency}
              onRemove={state.handleRemoveDependency}
              onAlignStartDate={state.handleAlignStartDate}
              isDark={isDark}
              inputCls={inputCls}
            />

            <TaskSubtasksSection
              subtasks={state.subtasks}
              defaultStartDate={state.startDate}
              defaultEndDate={state.endDate}
              defaultAssigneeId={state.selectedAssigneeIds[0]}
              selectableMembers={state.selectableMembers}
              onAdd={state.handleAddSubtask}
              onToggle={state.handleToggleSubtask}
              onDelete={state.handleDeleteSubtask}
              isDark={isDark}
              inputCls={inputCls}
            />

            {/* Description */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Description détaillée
              </label>
              <textarea
                value={state.description}
                onChange={(e) => state.setDescription(e.target.value)}
                rows={3}
                placeholder="Notes, spécifications ou critères d'acceptation..."
                className={`${inputCls} resize-none leading-relaxed`}
              />
            </div>

            <TaskTagsSection
              projectCategory={project?.category ?? 'informatique'}
              availableTags={availableTags}
              selectedTagIds={state.selectedTagIds}
              onToggleTag={state.handleToggleTag}
              onCreateAndSelectTag={state.handleCreateAndSelectTag}
              isDark={isDark}
              inputCls={inputCls}
            />

            <TaskAssigneesSection
              taskId={task.id}
              columnId={state.columnId}
              startDate={state.startDate}
              endDate={state.endDate}
              estimatedHours={state.validEstimatedHours}
              allProjectTasks={allProjectTasks}
              selectableMembers={state.selectableMembers}
              selectedAssigneeIds={state.selectedAssigneeIds}
              loadingMembers={state.loadingMembers}
              onToggleAssignee={state.handleToggleAssignee}
              isDark={isDark}
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void state.handleSave()}
              disabled={state.isSaving || state.hasDateOrderError || !state.title.trim()}
              className="px-6 py-2.5 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 transition-all shadow-md cursor-pointer"
            >
              {state.isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </motion.div>
      </div>

      <ConfirmDialog
        isOpen={state.isDeleteConfirmOpen}
        theme={theme}
        title="Supprimer cette tâche ?"
        message={`Êtes-vous sûr de vouloir supprimer la tâche « ${task.title} » ainsi que ses sous-tâches et contraintes ? Cette action est irréversible.`}
        confirmLabel="Supprimer la tâche"
        isLoading={state.isDeleting}
        onCancel={() => state.setIsDeleteConfirmOpen(false)}
        onConfirm={state.handleConfirmDelete}
      />
    </AnimatePresence>
  )
}
