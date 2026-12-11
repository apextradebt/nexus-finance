import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Trash2, Calendar, Clock, AlertTriangle } from 'lucide-react'
import type {
  Task,
  TimelineColumnId,
  RoadmapColumnMeta,
  Tag,
  TeamMember,
  PastelColor,
  Project,
  TaskDependency,
  TaskDependencyType,
  SubTask,
} from '../../types/roadmap'
import type { CompanyMember } from '../../types/user'
import { roadmapApi } from '../../services/roadmapApi'
import { ConfirmDialog } from '../common/ConfirmDialog'
import {
  TaskAssigneesSection,
  TaskDependenciesSection,
  TaskSubtasksSection,
  TaskTagsSection,
  addDaysToIso,
  diffDaysInclusive,
  formatShortFr,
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

  const [currentTaskId, setCurrentTaskId] = useState(task?.id)
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [columnId, setColumnId] = useState<TimelineColumnId>(task?.columnId || 'unplanned')
  const [stackId, setStackId] = useState<number | undefined>(task?.stackId)
  const [startDate, setStartDate] = useState(task?.startDate || '')
  const [endDate, setEndDate] = useState(
    task?.endDate || (task?.dueDateIso ? task.dueDateIso.slice(0, 10) : ''),
  )
  const [estimatedHours, setEstimatedHours] = useState<string>(
    task?.estimatedHours !== undefined ? String(task.estimatedHours) : '',
  )
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(task?.tagIds || [])
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>(
    task?.assigneeIds || [],
  )
  const [dependencies, setDependencies] = useState<TaskDependency[]>(
    task?.dependencies || [],
  )
  const [subtasks, setSubtasks] = useState<SubTask[]>(task?.subtasks || [])
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [companyMembers, setCompanyMembers] = useState<CompanyMember[]>([])
  const [loadingMembers, setLoadingMembers] = useState(false)

  if (task && currentTaskId !== task.id) {
    setCurrentTaskId(task.id)
    setTitle(task.title)
    setDescription(task.description || '')
    setColumnId(task.columnId)
    setStackId(task.stackId)
    setStartDate(task.startDate || '')
    setEndDate(task.endDate || (task.dueDateIso ? task.dueDateIso.slice(0, 10) : ''))
    setEstimatedHours(task.estimatedHours !== undefined ? String(task.estimatedHours) : '')
    setSelectedTagIds(task.tagIds || [])
    setSelectedAssigneeIds(task.assigneeIds || [])
    setDependencies(task.dependencies || [])
    setSubtasks(task.subtasks || [])
  }

  useEffect(() => {
    if (!isOpen || !project?.companyId) return
    let cancelled = false
    setLoadingMembers(true)
    void roadmapApi
      .fetchCompanyMembers(project.companyId)
      .then((members) => {
        if (!cancelled) setCompanyMembers(members)
      })
      .catch(() => {
        if (!cancelled) setCompanyMembers([])
      })
      .finally(() => {
        if (!cancelled) setLoadingMembers(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen, project?.companyId])

  const selectableMembers: CompanyMember[] = useMemo(() => {
    const raw: CompanyMember[] =
      project?.companyId && companyMembers.length > 0
        ? companyMembers
        : teamMembers.map((m) => ({
            id: m.id,
            userId: m.id,
            identifiant: m.id,
            name: m.name,
            prenom: m.name.split(' ')[0] || m.name,
            nom: m.name.split(' ').slice(1).join(' '),
            role: m.role,
            email: '',
            heuresParSemaine: 35,
            maxTachesParalleles: 3,
            horairesTravail: '09:00 - 18:00',
            joursTravail: 5,
          }))

    const seen = new Set<string>()
    return raw.filter((m) => {
      const key = (m.identifiant || m.id).toLowerCase()
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [companyMembers, project?.companyId, teamMembers])

  const durationDays = diffDaysInclusive(startDate, endDate)
  const hasDateOrderError = Boolean(startDate && endDate && endDate < startDate)
  const parsedHours = estimatedHours.trim()
    ? Number(estimatedHours.replace(',', '.'))
    : undefined
  const validEstimatedHours =
    parsedHours !== undefined && Number.isFinite(parsedHours) && parsedHours >= 0
      ? parsedHours
      : undefined

  if (!isOpen || !task) return null

  const inputCls = `w-full px-3.5 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-white placeholder:text-slate-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
  }`

  const handleSave = async () => {
    if (!title.trim() || isSaving || hasDateOrderError) return
    setIsSaving(true)
    const effectiveEnd = endDate || undefined
    await onSave({
      ...task,
      title: title.trim(),
      description: description.trim(),
      columnId,
      stackId,
      startDate: startDate || undefined,
      endDate: effectiveEnd,
      estimatedHours: validEstimatedHours,
      dueDate: effectiveEnd ? formatShortFr(effectiveEnd) : '',
      dueDateIso: effectiveEnd ? `${effectiveEnd}T12:00:00.000Z` : null,
      tagIds: selectedTagIds,
      assigneeIds: selectedAssigneeIds,
      dependencies,
      subtasks,
    })
    setIsSaving(false)
    onClose()
  }

  const handleToggleTag = async (tagId: string) => {
    const selected = selectedTagIds.includes(tagId)
    setSelectedTagIds((prev) =>
      selected ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    )
    if (selected) await onRemoveTag?.(task.id, tagId)
    else await onAssignTag?.(task.id, tagId)
  }

  const handleCreateAndSelectTag = async (name: string, color: PastelColor) => {
    const created = await onCreateTag(name, color)
    if (created) {
      setSelectedTagIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]))
      await onAssignTag?.(task.id, created.id)
    }
  }

  const handleAddDependency = (
    predecessorId: string,
    type: TaskDependencyType,
    lagDays: number,
  ) => {
    if (dependencies.some((d) => d.predecessorId === predecessorId)) return
    setDependencies((prev) => [...prev, { predecessorId, type, lagDays }])
  }

  const handleAlignStartDate = (earliestAllowedStart: string) => {
    const currentDur = durationDays && durationDays > 0 ? durationDays - 1 : 2
    setStartDate(earliestAllowedStart)
    setEndDate(addDaysToIso(earliestAllowedStart, currentDur))
  }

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
                onClick={() => setIsDeleteConfirmOpen(true)}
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
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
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
                          stackId ||
                            columns.find((c) => c.id === columnId)?.stackId ||
                            columns[0]?.stackId ||
                            columnId,
                        )
                      : columnId
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    const matched = columns.find(
                      (c) =>
                        (c.stackId > 0 ? String(c.stackId) : c.id) === val,
                    )
                    if (matched) {
                      setColumnId(matched.id)
                      setStackId(matched.stackId || undefined)
                    } else {
                      setColumnId(val as TimelineColumnId)
                      setStackId(undefined)
                    }
                  }}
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

            {/* Planification (Début, Fin, Heures) */}
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Calendar size={14} className="text-indigo-500" />
                  Planification (Début &amp; Fin)
                </span>
                {durationDays !== null && durationDays > 0 && (
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                    Durée : {durationDays} jour{durationDays > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Date de début
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value
                      setStartDate(val)
                      if (val && (!endDate || endDate < val)) setEndDate(addDaysToIso(val, 2))
                    }}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mb-1">
                    <Clock size={11} />
                    Charge estimée (h)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    placeholder="Ex: 14"
                    className={inputCls}
                  />
                </div>
              </div>

              {hasDateOrderError && (
                <p className="text-xs font-medium text-rose-500 flex items-center gap-1.5">
                  <AlertTriangle size={13} />
                  La date de fin doit être postérieure ou égale à la date de début.
                </p>
              )}
            </div>

            <TaskDependenciesSection
              taskId={task.id}
              startDate={startDate}
              allProjectTasks={allProjectTasks}
              dependencies={dependencies}
              onAdd={handleAddDependency}
              onRemove={(id) => setDependencies((p) => p.filter((d) => d.predecessorId !== id))}
              onAlignStartDate={handleAlignStartDate}
              isDark={isDark}
              inputCls={inputCls}
            />

            <TaskSubtasksSection
              subtasks={subtasks}
              defaultStartDate={startDate}
              defaultEndDate={endDate}
              defaultAssigneeId={selectedAssigneeIds[0]}
              selectableMembers={selectableMembers}
              onAdd={(sub) => setSubtasks((p) => [...p, sub])}
              onToggle={(id) =>
                setSubtasks((p) =>
                  p.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)),
                )
              }
              onDelete={(id) => setSubtasks((p) => p.filter((s) => s.id !== id))}
              isDark={isDark}
              inputCls={inputCls}
            />

            {/* Description */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Description détaillée
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Notes, spécifications ou critères d'acceptation..."
                className={`${inputCls} resize-none leading-relaxed`}
              />
            </div>

            <TaskTagsSection
              projectCategory={project?.category ?? 'informatique'}
              availableTags={availableTags}
              selectedTagIds={selectedTagIds}
              onToggleTag={handleToggleTag}
              onCreateAndSelectTag={handleCreateAndSelectTag}
              isDark={isDark}
              inputCls={inputCls}
            />

            <TaskAssigneesSection
              taskId={task.id}
              columnId={columnId}
              startDate={startDate}
              endDate={endDate}
              estimatedHours={validEstimatedHours}
              allProjectTasks={allProjectTasks}
              selectableMembers={selectableMembers}
              selectedAssigneeIds={selectedAssigneeIds}
              loadingMembers={loadingMembers}
              onToggleAssignee={(id) =>
                setSelectedAssigneeIds((p) =>
                  p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
                )
              }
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
              onClick={() => void handleSave()}
              disabled={isSaving || hasDateOrderError || !title.trim()}
              className="px-6 py-2.5 bg-[#111827] text-white text-xs font-semibold rounded-full hover:bg-black disabled:opacity-40 transition-all shadow-md cursor-pointer"
            >
              {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </motion.div>
      </div>

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        theme={theme}
        title="Supprimer cette tâche ?"
        message={`Êtes-vous sûr de vouloir supprimer la tâche « ${task.title} » ainsi que ses sous-tâches et contraintes ? Cette action est irréversible.`}
        confirmLabel="Supprimer la tâche"
        isLoading={isDeleting}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={async () => {
          setIsDeleting(true)
          await onDelete(task.id)
          setIsDeleting(false)
          setIsDeleteConfirmOpen(false)
          onClose()
        }}
      />
    </AnimatePresence>
  )
}
