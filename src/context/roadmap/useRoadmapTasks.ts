import { useCallback, useMemo, useRef, useState } from 'react'
import { roadmapApi, toIsoDateString } from '../../services/roadmapApi'
import type {
  PastelColor,
  Project,
  RoadmapColumnMeta,
  Tag,
  Task,
  TimelineColumnId,
} from '../../types/roadmap'
import {
  DEFAULT_COLUMNS,
  formatShortDate,
  getErrorMessage,
  parseBoardResponse,
  resolveHexWithoutHash,
} from './roadmapHelpers'
import type { MergeMembersFn, PushToastFn } from './roadmapTypes'

interface UseRoadmapTasksArgs {
  activeProject: Project | null
  resolvedProjectId: string
  mergeMembers: MergeMembersFn
  pushToast: PushToastFn
  onTaskDeleted: (taskId: string) => void
}

export function useRoadmapTasks({
  activeProject,
  resolvedProjectId,
  mergeMembers,
  pushToast,
  onTaskDeleted,
}: UseRoadmapTasksArgs) {
  const [columns, setColumns] = useState<RoadmapColumnMeta[]>(DEFAULT_COLUMNS)
  const [tasks, setTasks] = useState<Task[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [isLoadingBoard, setIsLoadingBoard] = useState(false)
  const isMutatingBoardRef = useRef(false)

  const refreshBoard = useCallback(
    async (silent = false) => {
      if (!resolvedProjectId) return
      if (!silent) setIsLoadingBoard(true)
      try {
        const board = await roadmapApi.fetchProjectBoard(resolvedProjectId)
        const parsed = parseBoardResponse(board)
        mergeMembers(parsed.discoveredUsers)
        setColumns(parsed.columns)
        setTags(parsed.tags)
        setTasks(parsed.tasks)
      } catch (err) {
        if (!silent) {
          const msg = getErrorMessage(err, 'Impossible de charger le tableau Kanban')
          pushToast('error', msg)
        }
      } finally {
        if (!silent) setIsLoadingBoard(false)
      }
    },
    [resolvedProjectId, mergeMembers, pushToast]
  )

  const activeProjectTasks = useMemo(
    () =>
      activeProject
        ? tasks.filter((t) => t.projectId === activeProject.id)
        : [],
    [tasks, activeProject]
  )

  const resolveStackId = useCallback(
    (columnId: TimelineColumnId): number => {
      const found = columns.find((c) => c.id === columnId)
      return found?.stackId || columns[0]?.stackId || 0
    },
    [columns]
  )

  const createTask = useCallback(
    async (
      title: string,
      columnId: TimelineColumnId = 'unplanned',
      description: string = '',
      dueDate: string = '',
      tagIds: string[] = [],
      assigneeIds: string[] = [],
      targetStackId?: number
    ): Promise<Task | null> => {
      if (!activeProject) return null
      const stackId = targetStackId || resolveStackId(columnId)
      if (!stackId) {
        pushToast('error', 'Colonne timeline introuvable sur ce tableau Deck')
        return null
      }
      const matchedColumn = columns.find((c) => c.stackId === stackId)
      const resolvedColumnId = matchedColumn?.id ?? columnId

      const colTasks = tasks.filter(
        (t) =>
          t.projectId === activeProject.id &&
          (stackId > 0 && t.stackId ? t.stackId === stackId : t.columnId === resolvedColumnId)
      )

      try {
        const created = await roadmapApi.createTask(activeProject.id, {
          stackId,
          title,
          description,
          duedate: toIsoDateString(dueDate),
          order: colTasks.length,
          assignedUsers: assigneeIds.length ? assigneeIds : undefined,
          tagIds: tagIds.length ? tagIds.map(Number).filter(Boolean) : undefined,
        })

        const finalStackId = created.stackId || stackId
        const mapped: Task = {
          id: String(created.id),
          projectId: activeProject.id,
          stackId: finalStackId,
          title: created.title,
          description: created.description || '',
          columnId: resolvedColumnId,
          tagIds: (created.tags ?? []).map((t) => String(t.id)),
          dueDate: formatShortDate(created.duedate) || dueDate,
          dueDateIso: created.duedate,
          assigneeIds: (created.assignedUsers ?? []).map((u) => u.uid),
          createdAt: created.createdAt
            ? new Date(created.createdAt * 1000).toISOString()
            : new Date().toISOString(),
          order: created.order,
        }

        setTasks((prev) => [...prev, mapped])
        pushToast('success', 'Tâche créée sur Deck')
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création de la tâche'))
        return null
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const moveTask = useCallback(
    async (
      taskId: string,
      targetColumnId: TimelineColumnId,
      newIndex?: number,
      explicitTargetStackId?: number
    ) => {
      if (!activeProject) return
      const targetStackId = explicitTargetStackId || resolveStackId(targetColumnId)
      if (!targetStackId) return
      const matchedColumn = columns.find((c) => c.stackId === targetStackId)
      const resolvedColumnId = matchedColumn?.id ?? targetColumnId

      const isSameTargetColumn = (t: Task) =>
        targetStackId > 0 && t.stackId
          ? t.stackId === targetStackId
          : t.columnId === resolvedColumnId

      const snapshot = tasks
      const movingTask = snapshot.find((t) => t.id === taskId)
      if (!movingTask) return

      const otherTasks = snapshot.filter((t) => t.id !== taskId)
      const targetColTasks = otherTasks
        .filter((t) => t.projectId === movingTask.projectId && isSameTargetColumn(t))
        .sort((a, b) => a.order - b.order)

      const computedOrder =
        typeof newIndex === 'number' ? newIndex : targetColTasks.length

      const optimisticMoved: Task = {
        ...movingTask,
        columnId: resolvedColumnId,
        stackId: targetStackId,
        order: computedOrder,
      }

      if (typeof newIndex === 'number') {
        targetColTasks.splice(newIndex, 0, optimisticMoved)
      } else {
        targetColTasks.push(optimisticMoved)
      }

      const reorderedTarget = targetColTasks.map((t, i) => ({ ...t, order: i }))
      const remaining = otherTasks.filter(
        (t) => !(t.projectId === movingTask.projectId && isSameTargetColumn(t))
      )

      setTasks([...remaining, ...reorderedTarget])
      isMutatingBoardRef.current = true

      try {
        await roadmapApi.moveTask(activeProject.id, taskId, {
          targetStackId,
          newOrder: computedOrder,
        })
      } catch (err) {
        setTasks(snapshot)
        pushToast(
          'error',
          getErrorMessage(err, 'Erreur lors du déplacement de la tâche — annulation')
        )
      } finally {
        isMutatingBoardRef.current = false
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const updateTask = useCallback(
    async (updated: Task) => {
      if (!activeProject) return
      const previous = tasks.find((t) => t.id === updated.id)
      const targetStackId = updated.stackId || resolveStackId(updated.columnId)
      const matchedColumn = columns.find((c) => c.stackId === targetStackId)
      const resolvedColumnId = matchedColumn?.id ?? updated.columnId

      isMutatingBoardRef.current = true
      setTasks((prev) =>
        prev.map((t) =>
          t.id === updated.id
            ? { ...updated, columnId: resolvedColumnId, stackId: targetStackId }
            : t
        )
      )

      try {
        const parsedIso =
          updated.endDate
            ? `${updated.endDate.slice(0, 10)}T12:00:00.000Z`
            : updated.dueDateIso !== undefined
              ? updated.dueDateIso
              : toIsoDateString(updated.dueDate) ?? null

        const saved = await roadmapApi.updateTask(activeProject.id, updated.id, {
          title: updated.title,
          description: updated.description ?? '',
          duedate: parsedIso,
          assignedUsers: updated.assigneeIds,
          order: updated.order,
          startDate: updated.startDate ?? null,
          endDate: updated.endDate ?? null,
          estimatedHours: updated.estimatedHours ?? null,
          dependencies: updated.dependencies ?? [],
          subtasks: updated.subtasks ?? [],
        })

        const stackChanged =
          previous &&
          targetStackId > 0 &&
          ((previous.stackId && previous.stackId !== targetStackId) ||
            previous.columnId !== resolvedColumnId)

        if (stackChanged) {
          await roadmapApi.moveTask(activeProject.id, updated.id, {
            targetStackId,
            newOrder: updated.order,
          })
        }

        setTasks((prev) =>
          prev.map((t) =>
            t.id === updated.id
              ? {
                  ...updated,
                  columnId: resolvedColumnId,
                  stackId: targetStackId || saved.stackId,
                  dueDate: formatShortDate(saved.duedate) || updated.dueDate,
                  dueDateIso: saved.duedate,
                  startDate: saved.startDate ?? updated.startDate,
                  endDate: saved.endDate ?? updated.endDate,
                  estimatedHours: saved.estimatedHours ?? updated.estimatedHours,
                  dependencies: saved.dependencies ?? updated.dependencies ?? [],
                  subtasks: saved.subtasks ?? updated.subtasks ?? [],
                }
              : t
          )
        )
        pushToast('success', 'Tâche mise à jour')
      } catch (err) {
        if (previous) {
          setTasks((prev) =>
            prev.map((t) => (t.id === updated.id ? previous : t))
          )
        }
        pushToast('error', getErrorMessage(err, 'Échec de la mise à jour de la tâche'))
      } finally {
        isMutatingBoardRef.current = false
      }
    },
    [activeProject, columns, pushToast, resolveStackId, tasks]
  )

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!activeProject) return
      const snapshot = tasks
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      onTaskDeleted(taskId)

      try {
        await roadmapApi.deleteTask(activeProject.id, taskId)
        pushToast('success', 'Tâche supprimée')
      } catch (err) {
        setTasks(snapshot)
        pushToast('error', getErrorMessage(err, 'Échec de la suppression de la tâche'))
      }
    },
    [activeProject, onTaskDeleted, pushToast, tasks]
  )

  const createTag = useCallback(
    async (name: string, color: PastelColor): Promise<Tag | null> => {
      if (!activeProject) return null
      try {
        const hexNoHash = resolveHexWithoutHash(color)
        const apiTag = await roadmapApi.createTag(activeProject.id, {
          title: name,
          color: hexNoHash,
        })
        const mapped: Tag = {
          id: String(apiTag.id),
          name: apiTag.title,
          color: `#${apiTag.color.replace(/^#/, '')}`,
        }
        setTags((prev) => [...prev, mapped])
        pushToast('success', `Tag "${mapped.name}" créé`)
        return mapped
      } catch (err) {
        pushToast('error', getErrorMessage(err, 'Échec de la création du tag'))
        return null
      }
    },
    [activeProject, pushToast]
  )

  const assignTagToTask = useCallback(
    async (taskId: string, tagId: string) => {
      if (!activeProject) return
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId && !t.tagIds.includes(tagId)
            ? { ...t, tagIds: [...t.tagIds, tagId] }
            : t
        )
      )
      try {
        await roadmapApi.assignTagToTask(activeProject.id, taskId, tagId)
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, tagIds: t.tagIds.filter((id) => id !== tagId) }
              : t
          )
        )
        pushToast('error', getErrorMessage(err, "Impossible d'ajouter le tag"))
      }
    },
    [activeProject, pushToast]
  )

  const removeTagFromTask = useCallback(
    async (taskId: string, tagId: string) => {
      if (!activeProject) return
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, tagIds: t.tagIds.filter((id) => id !== tagId) }
            : t
        )
      )
      try {
        await roadmapApi.removeTagFromTask(activeProject.id, taskId, tagId)
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId && !t.tagIds.includes(tagId)
              ? { ...t, tagIds: [...t.tagIds, tagId] }
              : t
          )
        )
        pushToast('error', getErrorMessage(err, 'Impossible de retirer le tag'))
      }
    },
    [activeProject, pushToast]
  )

  return {
    columns,
    tasks,
    activeProjectTasks,
    tags,
    isLoadingBoard,
    isMutatingBoardRef,
    refreshBoard,
    createTask,
    moveTask,
    updateTask,
    deleteTask,
    createTag,
    assignTagToTask,
    removeTagFromTask,
  }
}
