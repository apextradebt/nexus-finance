import type { Task, TimelineColumnId } from '../../../types/roadmap'
import { dateToDayIndex, dayIndexToDate, todayIsoDate } from './ganttDates'
import type { GanttDependency, GanttMetaStore, GanttStatus } from './ganttTypes'

const COLUMN_ORDER: Record<TimelineColumnId, number> = {
  done: 0,
  this_week: 1,
  next_week: 2,
  this_month: 3,
  unplanned: 4,
}

export function defaultProgressFromColumn(columnId: TimelineColumnId): number {
  if (columnId === 'done') return 100
  if (columnId === 'this_week') return 60
  return 0
}

export function defaultStatus(
  columnId: TimelineColumnId,
  progress: number,
  isMilestone: boolean
): GanttStatus {
  if (isMilestone) return 'Jalon'
  if (columnId === 'done' || progress >= 100) return 'Terminé'
  if (columnId === 'this_week' || progress > 0) return 'En cours'
  return 'À faire'
}

export function requiredStartFromDependency(
  pred: { startDay: number; endDay: number },
  succDuration: number,
  dep: GanttDependency
): number {
  if (dep.type === 'SS') return pred.startDay + dep.lagDays
  if (dep.type === 'FF') return pred.endDay + dep.lagDays - succDuration
  // FS (Finish-to-Start)
  return pred.endDay + dep.lagDays
}

/**
 * Ensures every Nextcloud Roadmap task has an entry in the Gantt metadata store,
 * deriving sensible initial dates, durations, and baseline from its Nextcloud dueDate & column.
 */
export function hydrateGanttMetaFromTasks(
  tasks: Task[],
  existingMeta: GanttMetaStore
): { meta: GanttMetaStore; changed: boolean } {
  const nextMeta: GanttMetaStore = { ...existingMeta }
  let changed = false

  const sortedTasks = [...tasks].sort((a, b) => {
    const colDiff = (COLUMN_ORDER[a.columnId] ?? 9) - (COLUMN_ORDER[b.columnId] ?? 9)
    if (colDiff !== 0) return colDiff
    return a.order - b.order
  })

  const todayIdx = dateToDayIndex(todayIsoDate())
  let cursorDay = todayIdx - 8

  for (let i = 0; i < sortedTasks.length; i++) {
    const task = sortedTasks[i]
    const existing = nextMeta[task.id]

    // Si la tâche possède des données explicites depuis le TaskDrawer / API (.tasks-meta.json),
    // synchroniser immédiatement les dates, dépendances et progression des sous-tâches.
    if (existing) {
      const hasApiStart = Boolean(task.startDate)
      const hasApiEnd = Boolean(task.endDate)
      const hasApiDeps = Array.isArray(task.dependencies)
      const subtasks = task.subtasks ?? []

      let nextStart = existing.startDate
      let nextDuration = existing.durationDays
      let nextDeps = existing.dependencies
      let nextProgress = existing.progress

      if (hasApiStart && task.startDate) {
        nextStart = task.startDate.slice(0, 10)
      }
      if (hasApiStart && hasApiEnd && task.startDate && task.endDate) {
        const sDay = dateToDayIndex(task.startDate)
        const eDay = dateToDayIndex(task.endDate)
        nextDuration = existing.isMilestone ? 0 : Math.max(1, eDay - sDay + 1)
      } else if (hasApiEnd && task.endDate && !hasApiStart) {
        const eDay = dateToDayIndex(task.endDate)
        const dur = Math.max(1, existing.durationDays || 4)
        nextStart = dayIndexToDate(eDay - dur + 1)
      }
      if (hasApiDeps && task.dependencies) {
        nextDeps = task.dependencies.map((d) => ({
          predecessorId: d.predecessorId,
          type: d.type,
          lagDays: d.lagDays ?? 0,
        }))
      }
      if (subtasks.length > 0) {
        const doneCount = subtasks.filter((s) => s.completed).length
        nextProgress = Math.round((doneCount / subtasks.length) * 100)
      }

      const depsChanged = JSON.stringify(nextDeps) !== JSON.stringify(existing.dependencies)
      if (
        nextStart !== existing.startDate ||
        nextDuration !== existing.durationDays ||
        depsChanged ||
        nextProgress !== existing.progress
      ) {
        nextMeta[task.id] = {
          ...existing,
          startDate: nextStart,
          durationDays: nextDuration,
          dependencies: nextDeps,
          progress: nextProgress,
        }
        changed = true
      }
      continue
    }

    changed = true
    const lowerTitle = task.title.toLowerCase()
    const isMilestone =
      lowerTitle.includes('jalon') ||
      lowerTitle.includes('livraison') ||
      lowerTitle.includes('mise en prod')

    let durationDays = isMilestone ? 0 : 4
    let startDay: number

    if (task.startDate && task.endDate) {
      startDay = dateToDayIndex(task.startDate)
      const endDayExplicit = dateToDayIndex(task.endDate)
      durationDays = isMilestone ? 0 : Math.max(1, endDayExplicit - startDay + 1)
    } else if (task.startDate) {
      startDay = dateToDayIndex(task.startDate)
    } else if (task.endDate || task.dueDateIso) {
      const dueDay = dateToDayIndex(task.endDate ?? task.dueDateIso!)
      startDay = isMilestone ? dueDay : dueDay - durationDays
    } else {
      if (task.columnId === 'done') {
        startDay = Math.min(cursorDay, todayIdx - 6)
      } else if (task.columnId === 'this_week') {
        startDay = Math.max(cursorDay, todayIdx - 2)
      } else if (task.columnId === 'next_week') {
        startDay = Math.max(cursorDay, todayIdx + 4)
      } else if (task.columnId === 'this_month') {
        startDay = Math.max(cursorDay, todayIdx + 10)
      } else {
        startDay = Math.max(cursorDay, todayIdx + 14)
      }
    }

    const endDay = startDay + durationDays
    cursorDay = Math.max(cursorDay, endDay)

    const dependencies: GanttDependency[] =
      task.dependencies && task.dependencies.length > 0
        ? task.dependencies.map((d) => ({
            predecessorId: d.predecessorId,
            type: d.type,
            lagDays: d.lagDays ?? 0,
          }))
        : []

    const subtasks = task.subtasks ?? []
    const initialProgress =
      subtasks.length > 0
        ? Math.round((subtasks.filter((s) => s.completed).length / subtasks.length) * 100)
        : defaultProgressFromColumn(task.columnId)

    const startDate = dayIndexToDate(startDay)
    const endDate = dayIndexToDate(Math.max(startDay, endDay))
    const costInternalHT = isMilestone ? 0 : durationDays * 440

    nextMeta[task.id] = {
      startDate,
      durationDays,
      parentId: null,
      dependencies,
      progress: initialProgress,
      isMilestone,
      costInternalHT,
      costBilledHT: isMilestone ? 0 : Math.round(costInternalHT * 1.55),
      workMode: 'Travail fixe',
      baselineStart: startDate,
      baselineEnd: endDate,
    }
  }

  return { meta: nextMeta, changed }
}
