import { useEffect, useMemo, useState } from 'react'
import type {
  PastelColor,
  Project,
  RoadmapColumnMeta,
  SubTask,
  Tag,
  Task,
  TaskDependency,
  TaskDependencyType,
  TeamMember,
  TimelineColumnId,
} from '../../../types/roadmap'
import type { CompanyMember } from '../../../types/user'
import { roadmapApi } from '../../../services/roadmapApi'
import { addDaysToIso, diffDaysInclusive, formatShortFr } from './dateHelpers'

export interface UseTaskDrawerStateParams {
  task: Task | null
  project: Project | null
  columns: RoadmapColumnMeta[]
  isOpen: boolean
  onClose: () => void
  onSave: (updatedTask: Task) => Promise<void> | void
  onDelete: (taskId: string) => Promise<void> | void
  onCreateTag: (name: string, color: PastelColor) => Promise<Tag | null>
  onAssignTag?: (taskId: string, tagId: string) => Promise<void>
  onRemoveTag?: (taskId: string, tagId: string) => Promise<void>
  teamMembers: TeamMember[]
}

export function useTaskDrawerState({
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
}: UseTaskDrawerStateParams) {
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

  const handleSave = async () => {
    if (!task || !title.trim() || isSaving || hasDateOrderError) return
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

  const handleConfirmDelete = async () => {
    if (!task) return
    setIsDeleting(true)
    await onDelete(task.id)
    setIsDeleting(false)
    setIsDeleteConfirmOpen(false)
    onClose()
  }

  const handleToggleTag = async (tagId: string) => {
    if (!task) return
    const selected = selectedTagIds.includes(tagId)
    setSelectedTagIds((prev) =>
      selected ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    )
    if (selected) await onRemoveTag?.(task.id, tagId)
    else await onAssignTag?.(task.id, tagId)
  }

  const handleCreateAndSelectTag = async (name: string, color: PastelColor) => {
    if (!task) return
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

  const handleRemoveDependency = (predecessorId: string) => {
    setDependencies((p) => p.filter((d) => d.predecessorId !== predecessorId))
  }

  const handleAlignStartDate = (earliestAllowedStart: string) => {
    const currentDur = durationDays && durationDays > 0 ? durationDays - 1 : 2
    setStartDate(earliestAllowedStart)
    setEndDate(addDaysToIso(earliestAllowedStart, currentDur))
  }

  const handleColumnChange = (val: string) => {
    const matched = columns.find(
      (c) => (c.stackId > 0 ? String(c.stackId) : c.id) === val,
    )
    if (matched) {
      setColumnId(matched.id)
      setStackId(matched.stackId || undefined)
    } else {
      setColumnId(val as TimelineColumnId)
      setStackId(undefined)
    }
  }

  const handleStartDateChange = (val: string) => {
    setStartDate(val)
    if (val && (!endDate || endDate < val)) setEndDate(addDaysToIso(val, 2))
  }

  const handleToggleAssignee = (id: string) => {
    setSelectedAssigneeIds((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
    )
  }

  const handleAddSubtask = (sub: SubTask) => {
    setSubtasks((p) => [...p, sub])
  }

  const handleToggleSubtask = (id: string) => {
    setSubtasks((p) =>
      p.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)),
    )
  }

  const handleDeleteSubtask = (id: string) => {
    setSubtasks((p) => p.filter((s) => s.id !== id))
  }

  return {
    title,
    setTitle,
    description,
    setDescription,
    columnId,
    stackId,
    startDate,
    endDate,
    setEndDate,
    estimatedHours,
    setEstimatedHours,
    selectedTagIds,
    selectedAssigneeIds,
    dependencies,
    subtasks,
    isSaving,
    isDeleteConfirmOpen,
    setIsDeleteConfirmOpen,
    isDeleting,
    loadingMembers,
    selectableMembers,
    durationDays,
    hasDateOrderError,
    validEstimatedHours,
    handleSave,
    handleConfirmDelete,
    handleToggleTag,
    handleCreateAndSelectTag,
    handleAddDependency,
    handleRemoveDependency,
    handleAlignStartDate,
    handleColumnChange,
    handleStartDateChange,
    handleToggleAssignee,
    handleAddSubtask,
    handleToggleSubtask,
    handleDeleteSubtask,
  }
}
