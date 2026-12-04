import type { Task, TeamMember, TimelineColumnId } from '../../../types/roadmap'

export type GanttZoomMode = 'day' | 'month' | 'year'
export type DependencyType = 'FS' | 'SS' | 'FF'
export type WorkMode = 'Travail fixe' | 'Durée fixe' | 'Unités fixes'
export type GanttStatus = 'Terminé' | 'En cours' | 'À faire' | 'Jalon'

export interface GanttDependency {
  predecessorId: string
  type: DependencyType
  lagDays: number
}

export interface GanttTaskMeta {
  startDate: string // YYYY-MM-DD
  durationDays: number // 0 for milestone, >= 1 for regular task
  parentId?: string | null
  dependencies: GanttDependency[]
  progress?: number // 0..100
  isMilestone?: boolean
  costInternalHT?: number
  costBilledHT?: number
  workMode?: WorkMode
  baselineStart?: string // YYYY-MM-DD
  baselineEnd?: string // YYYY-MM-DD
  code?: string // e.g. "1.1", "1.2"
}

export type GanttMetaStore = Record<string, GanttTaskMeta>

export interface GanttComputedTask {
  id: string
  task: Task
  code: string
  title: string
  parentId: string | null
  isSummary: boolean
  isMilestone: boolean
  depth: number
  assignee: TeamMember | null
  status: GanttStatus
  progress: number
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD (inclusive for duration >= 1, equal to startDate for milestone)
  startDay: number // integer day index (days since epoch)
  endDay: number // exclusive day index (startDay + max(durationDays, 0))
  durationDays: number
  hours: number
  dependencies: GanttDependency[]
  workMode: WorkMode
  costInternalHT: number
  costBilledHT: number
  baselineStart: string
  baselineEnd: string
  baselineStartDay: number
  baselineEndDay: number
  // CPM fields
  earlyStartDay: number
  earlyFinishDay: number
  lateStartDay: number
  lateFinishDay: number
  slackDays: number
  isCritical: boolean
  hasConflict: boolean
}

export interface GanttDecision {
  id: string
  kind: 'conflict' | 'optimization'
  taskId: string
  taskTitle: string
  severity: 'critical' | 'simple'
  badgeLabel: string
  description: string
  deltaDays: number
  targetStartDate: string
  cascadeTaskIds: string[]
  /** When kind === 'conflict', reverting moves the offending predecessor back if user clicks "Non" */
  predecessorId?: string
  revertPredecessorStartDate?: string
}

const MS_PER_DAY = 86_400_000

export function dateToDayIndex(isoDate: string): number {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return dateToDayIndex(todayIsoDate())
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY)
}

export function dayIndexToDate(dayIndex: number): string {
  const dt = new Date(dayIndex * MS_PER_DAY)
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayIsoDate(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysIso(isoDate: string, days: number): string {
  return dayIndexToDate(dateToDayIndex(isoDate) + days)
}

export function formatIsoShortFr(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return isoDate
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}

export function formatCurrencyHT(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))} €`
}

export function getIsoWeekNumber(dayIndex: number): { week: number; year: number; monthShort: string } {
  const dt = new Date(dayIndex * MS_PER_DAY)
  const target = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()))
  const dayNum = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const week = Math.ceil((((target.getTime() - yearStart.getTime()) / MS_PER_DAY) + 1) / 7)
  const monthShort = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' })
    .format(dt)
    .replace('.', '')
    .toUpperCase()
  return { week, year: dt.getUTCFullYear(), monthShort }
}

const storageKey = (projectId: string) => `nexus_project_gantt_meta_v1_${projectId}`

export function loadGanttMeta(projectId: string): GanttMetaStore {
  try {
    const raw = localStorage.getItem(storageKey(projectId))
    if (!raw) return {}
    const parsed = JSON.parse(raw) as GanttMetaStore
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveGanttMeta(projectId: string, meta: GanttMetaStore): void {
  try {
    localStorage.setItem(storageKey(projectId), JSON.stringify(meta))
  } catch {
    // ignore storage quota errors
  }
}

const COLUMN_ORDER: Record<TimelineColumnId, number> = {
  done: 0,
  this_week: 1,
  next_week: 2,
  this_month: 3,
  unplanned: 4,
}

function defaultProgressFromColumn(columnId: TimelineColumnId): number {
  if (columnId === 'done') return 100
  if (columnId === 'this_week') return 60
  return 0
}

function defaultStatus(
  columnId: TimelineColumnId,
  progress: number,
  isMilestone: boolean
): GanttStatus {
  if (isMilestone) return 'Jalon'
  if (columnId === 'done' || progress >= 100) return 'Terminé'
  if (columnId === 'this_week' || progress > 0) return 'En cours'
  return 'À faire'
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

function requiredStartFromDependency(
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
 * Computes hierarchical display order, summary rollups, Critical Path Method (CPM),
 * and actionable Decisions (Conflicts & Optimizations).
 */
export function computeGanttModel(
  tasks: Task[],
  metaStore: GanttMetaStore,
  teamMembers: TeamMember[],
  dismissedDecisionIds: Set<string>
): {
  items: GanttComputedTask[]
  decisions: GanttDecision[]
  projectStartDay: number
  projectEndDay: number
  totalCostInternalHT: number
  totalCostBilledHT: number
} {
  const memberMap = new Map(teamMembers.map((m) => [m.id, m]))
  const taskMap = new Map(tasks.map((t) => [t.id, t]))

  // Build children map
  const childrenByParent = new Map<string, Task[]>()
  const rootTasks: Task[] = []

  const sortedRaw = [...tasks].sort((a, b) => {
    const ma = metaStore[a.id]
    const mb = metaStore[b.id]
    const sa = ma?.startDate ? dateToDayIndex(ma.startDate) : 0
    const sb = mb?.startDate ? dateToDayIndex(mb.startDate) : 0
    if (sa !== sb) return sa - sb
    return a.order - b.order
  })

  for (const t of sortedRaw) {
    const pid = metaStore[t.id]?.parentId
    if (pid && pid !== t.id && taskMap.has(pid)) {
      const list = childrenByParent.get(pid) ?? []
      list.push(t)
      childrenByParent.set(pid, list)
    } else {
      rootTasks.push(t)
    }
  }

  // Flatten hierarchy with auto WBS codes (1.1, 1.2, ...)
  const ordered: Array<{ task: Task; depth: number; parentId: string | null; code: string }> = []
  let topIndex = 1
  for (const root of rootTasks) {
    const rootCode = metaStore[root.id]?.code || `1.${topIndex}`
    ordered.push({ task: root, depth: 0, parentId: null, code: rootCode })
    const kids = childrenByParent.get(root.id) ?? []
    kids.forEach((child, cIdx) => {
      const childCode = metaStore[child.id]?.code || `${rootCode}.${cIdx + 1}`
      ordered.push({ task: child, depth: 1, parentId: root.id, code: childCode })
    })
    topIndex++
  }

  // Pass 1: Build base items
  const itemById = new Map<string, GanttComputedTask>()
  const todayIdx = dateToDayIndex(todayIsoDate())

  for (const entry of ordered) {
    const { task, depth, parentId, code } = entry
    const m = metaStore[task.id]
    const hasChildren = (childrenByParent.get(task.id)?.length ?? 0) > 0
    const isMilestone = !hasChildren && Boolean(m?.isMilestone)
    const durationDays = isMilestone ? 0 : Math.max(1, m?.durationDays ?? 3)
    const startDay = m?.startDate ? dateToDayIndex(m.startDate) : todayIdx
    const endDay = startDay + durationDays
    const progress =
      typeof m?.progress === 'number'
        ? Math.max(0, Math.min(100, m.progress))
        : defaultProgressFromColumn(task.columnId)

    const validDeps = (m?.dependencies ?? []).filter(
      (d) => d.predecessorId !== task.id && taskMap.has(d.predecessorId)
    )

    const baselineStart = m?.baselineStart || dayIndexToDate(startDay)
    const baselineEnd = m?.baselineEnd || dayIndexToDate(endDay)
    const firstAssigneeId = task.assigneeIds[0]
    const assignee = firstAssigneeId ? (memberMap.get(firstAssigneeId) ?? null) : null

    const costInternalHT = isMilestone ? 0 : (m?.costInternalHT ?? durationDays * 440)
    const costBilledHT = isMilestone ? 0 : (m?.costBilledHT ?? Math.round(costInternalHT * 1.55))

    const item: GanttComputedTask = {
      id: task.id,
      task,
      code,
      title: task.title,
      parentId,
      isSummary: hasChildren,
      isMilestone,
      depth,
      assignee,
      status: defaultStatus(task.columnId, progress, isMilestone),
      progress,
      startDate: dayIndexToDate(startDay),
      endDate: dayIndexToDate(endDay),
      startDay,
      endDay,
      durationDays,
      hours: durationDays * 8,
      dependencies: validDeps,
      workMode: m?.workMode ?? 'Travail fixe',
      costInternalHT,
      costBilledHT,
      baselineStart,
      baselineEnd,
      baselineStartDay: dateToDayIndex(baselineStart),
      baselineEndDay: dateToDayIndex(baselineEnd),
      earlyStartDay: startDay,
      earlyFinishDay: endDay,
      lateStartDay: startDay,
      lateFinishDay: endDay,
      slackDays: 0,
      isCritical: false,
      hasConflict: false,
    }
    itemById.set(task.id, item)
  }

  // Pass 2: Rollup summary parent tasks from children
  for (const [parentId, kids] of childrenByParent.entries()) {
    const parent = itemById.get(parentId)
    if (!parent || kids.length === 0) continue
    const kidItems = kids
      .map((k) => itemById.get(k.id))
      .filter((x): x is GanttComputedTask => Boolean(x))
    if (kidItems.length === 0) continue

    const minChildStart = Math.min(...kidItems.map((k) => k.startDay))
    const maxChildEnd = Math.max(...kidItems.map((k) => k.endDay))
    // Keep parent start if parent starts earlier (so child optimization opportunities show up!)
    const summaryStart = Math.min(parent.startDay, minChildStart)
    const summaryEnd = Math.max(parent.endDay, maxChildEnd)
    const summaryDuration = Math.max(1, summaryEnd - summaryStart)
    const totalChildDur = kidItems.reduce((acc, k) => acc + Math.max(1, k.durationDays), 0)
    const weightedProgress = Math.round(
      kidItems.reduce((acc, k) => acc + k.progress * Math.max(1, k.durationDays), 0) /
        Math.max(1, totalChildDur)
    )
    const sumInternal = kidItems.reduce((acc, k) => acc + k.costInternalHT, 0)
    const sumBilled = kidItems.reduce((acc, k) => acc + k.costBilledHT, 0)

    parent.startDay = summaryStart
    parent.endDay = summaryEnd
    parent.startDate = dayIndexToDate(summaryStart)
    parent.endDate = dayIndexToDate(summaryEnd)
    parent.durationDays = summaryDuration
    parent.hours = summaryDuration * 8
    parent.progress = weightedProgress
    parent.status =
      weightedProgress >= 100
        ? 'Terminé'
        : weightedProgress > 0
          ? 'En cours'
          : 'À faire'
    parent.costInternalHT = sumInternal
    parent.costBilledHT = sumBilled
  }

  const items = ordered
    .map((o) => itemById.get(o.task.id))
    .filter((x): x is GanttComputedTask => Boolean(x))

  if (items.length === 0) {
    return {
      items: [],
      decisions: [],
      projectStartDay: todayIdx - 7,
      projectEndDay: todayIdx + 21,
      totalCostInternalHT: 0,
      totalCostBilledHT: 0,
    }
  }

  // Pass 3: CPM Forward & Backward Pass
  const projectStartDay = Math.min(...items.map((i) => i.startDay))

  // Build adjacency for CPM (include parent->child start constraint so child CPM knows parent start)
  const successorsById = new Map<string, Array<{ id: string; dep: GanttDependency }>>()
  for (const item of items) {
    for (const dep of item.dependencies) {
      const list = successorsById.get(dep.predecessorId) ?? []
      list.push({ id: item.id, dep })
      successorsById.set(dep.predecessorId, list)
    }
  }

  // Forward pass (Bellman-Ford style relaxation up to N iterations to be cycle-safe)
  for (const item of items) {
    item.earlyStartDay = item.startDay
    item.earlyFinishDay = item.startDay + item.durationDays
  }
  for (let pass = 0; pass < items.length; pass++) {
    let updated = false
    for (const item of items) {
      let minAllowed = item.parentId
        ? (itemById.get(item.parentId)?.earlyStartDay ?? item.startDay)
        : projectStartDay
      if (item.dependencies.length === 0 && !item.parentId) {
        minAllowed = item.startDay
      }
      for (const dep of item.dependencies) {
        const pred = itemById.get(dep.predecessorId)
        if (!pred) continue
        const req = requiredStartFromDependency(
          { startDay: pred.earlyStartDay, endDay: pred.earlyFinishDay },
          item.durationDays,
          dep
        )
        if (req > minAllowed) minAllowed = req
      }
      if (minAllowed > item.earlyStartDay) {
        item.earlyStartDay = minAllowed
        item.earlyFinishDay = minAllowed + item.durationDays
        updated = true
      }
    }
    if (!updated) break
  }

  const projectEndDay = Math.max(...items.map((i) => Math.max(i.endDay, i.earlyFinishDay)))

  // Backward pass
  for (const item of items) {
    item.lateFinishDay = projectEndDay
    item.lateStartDay = projectEndDay - item.durationDays
  }

  // For children of a summary task, constrain lateFinish by summary's lateFinish
  for (let pass = 0; pass < items.length; pass++) {
    let updated = false
    for (const item of items) {
      let maxFinish = projectEndDay
      const succs = successorsById.get(item.id) ?? []
      for (const { id: succId, dep } of succs) {
        const succ = itemById.get(succId)
        if (!succ) continue
        let candidateFinish = projectEndDay
        if (dep.type === 'FS') {
          candidateFinish = succ.lateStartDay - dep.lagDays
        } else if (dep.type === 'SS') {
          candidateFinish = succ.lateStartDay - dep.lagDays + item.durationDays
        } else if (dep.type === 'FF') {
          candidateFinish = succ.lateFinishDay - dep.lagDays
        }
        if (candidateFinish < maxFinish) maxFinish = candidateFinish
      }
      if (item.parentId) {
        const parent = itemById.get(item.parentId)
        if (parent && parent.lateFinishDay < maxFinish) {
          maxFinish = parent.lateFinishDay
        }
      }
      if (maxFinish < item.lateFinishDay) {
        item.lateFinishDay = maxFinish
        item.lateStartDay = maxFinish - item.durationDays
        updated = true
      }
    }
    if (!updated) break
  }

  // Slack & Critical Path flags
  for (const item of items) {
    item.slackDays = Math.max(0, item.lateStartDay - item.startDay)
    item.isCritical = item.slackDays === 0
  }

  // Pass 4: Detect Conflicts & Optimizations for "DÉCISIONS & VUE D'ENSEMBLE DES MODIFICATIONS"
  const decisions: GanttDecision[] = []

  // Helper: collect all transitive successors for a task
  const collectCascade = (startId: string): string[] => {
    const visited = new Set<string>([startId])
    const queue = [startId]
    while (queue.length > 0) {
      const curr = queue.shift()!
      for (const { id: nextId } of successorsById.get(curr) ?? []) {
        if (!visited.has(nextId)) {
          visited.add(nextId)
          queue.push(nextId)
        }
      }
      for (const child of childrenByParent.get(curr) ?? []) {
        if (!visited.has(child.id)) {
          visited.add(child.id)
          queue.push(child.id)
        }
      }
    }
    return Array.from(visited)
  }

  // 4A. Dependency violation conflicts (when moving/extending a task overlaps a dependent task)
  for (const item of items) {
    for (const dep of item.dependencies) {
      const pred = itemById.get(dep.predecessorId)
      if (!pred) continue
      const reqStart = requiredStartFromDependency(pred, item.durationDays, dep)
      if (item.startDay < reqStart) {
        const overlap = reqStart - item.startDay
        item.hasConflict = true
        pred.hasConflict = true
        const decisionId = `conflict:${pred.id}->${item.id}:${reqStart}`
        if (!dismissedDecisionIds.has(decisionId)) {
          const cascade = collectCascade(item.id)
          const extraCount = Math.max(0, cascade.length - 1)
          const cascadeNote =
            extraCount > 0
              ? ` (+${extraCount} tâche${extraCount > 1 ? 's' : ''} impactée${extraCount > 1 ? 's' : ''})`
              : ''
          decisions.push({
            id: decisionId,
            kind: 'conflict',
            taskId: item.id,
            taskTitle: item.title,
            severity: item.isCritical || pred.isCritical ? 'critical' : 'simple',
            badgeLabel:
              item.isCritical || pred.isCritical ? 'Conflit critique' : 'Conflit',
            description: `Chevauchement de ${overlap} j avec ${pred.code} ${pred.title} (${dep.type}). Décaler de +${overlap} j${cascadeNote} ?`,
            deltaDays: overlap,
            targetStartDate: dayIndexToDate(reqStart),
            cascadeTaskIds: cascade,
            predecessorId: pred.id,
            revertPredecessorStartDate: dayIndexToDate(pred.startDay - overlap),
          })
        }
      }
    }
  }

  // 4B. Optimizations (tasks that can be advanced earlier with zero conflict!)
  for (const item of items) {
    if (item.isSummary || item.isMilestone || item.hasConflict) continue

    let earliestAllowed: number | null = null
    let anchorLabel = ''

    if (item.parentId) {
      const parent = itemById.get(item.parentId)
      if (parent) {
        earliestAllowed = parent.startDay
        anchorLabel = `au début de ${parent.code} ${parent.title}`
      }
    }

    if (item.dependencies.length > 0) {
      let maxDepStart = -Infinity
      let lastPredLabel = ''
      for (const dep of item.dependencies) {
        const pred = itemById.get(dep.predecessorId)
        if (!pred) continue
        const req = requiredStartFromDependency(pred, item.durationDays, dep)
        if (req > maxDepStart) {
          maxDepStart = req
          lastPredLabel = `juste après ${pred.code} ${pred.title}`
        }
      }
      if (maxDepStart > -Infinity) {
        if (earliestAllowed === null || maxDepStart > earliestAllowed) {
          earliestAllowed = maxDepStart
          anchorLabel = lastPredLabel
        }
      }
    }

    if (earliestAllowed !== null && item.startDay > earliestAllowed) {
      const advanceDays = item.startDay - earliestAllowed
      const decisionId = `opt:${item.id}:${earliestAllowed}`
      if (!dismissedDecisionIds.has(decisionId)) {
        decisions.push({
          id: decisionId,
          kind: 'optimization',
          taskId: item.id,
          taskTitle: item.title,
          severity: item.isCritical ? 'critical' : 'simple',
          badgeLabel: item.isCritical ? 'Tâche critique' : 'Tâche simple',
          description: `Peut être avancée de ${advanceDays} j ${anchorLabel}. Optimiser ?`,
          deltaDays: -advanceDays,
          targetStartDate: dayIndexToDate(earliestAllowed),
          cascadeTaskIds: [item.id],
        })
      }
    }
  }

  // Top-level cost totals (avoid double counting children already rolled into parent)
  const topLevelItems = items.filter((i) => !i.parentId)
  const totalCostInternalHT = topLevelItems.reduce((s, i) => s + i.costInternalHT, 0)
  const totalCostBilledHT = topLevelItems.reduce((s, i) => s + i.costBilledHT, 0)

  return {
    items,
    decisions,
    projectStartDay,
    projectEndDay,
    totalCostInternalHT,
    totalCostBilledHT,
  }
}

/**
 * Applies a decision ("Oui") to the metadata store, returning the updated store
 * and the list of task IDs whose end dates changed (so we can sync due dates to Nextcloud).
 */
export function applyGanttDecision(
  decision: GanttDecision,
  items: GanttComputedTask[],
  metaStore: GanttMetaStore
): { nextMeta: GanttMetaStore; changedTaskIds: string[] } {
  const nextMeta: GanttMetaStore = {}
  for (const [k, v] of Object.entries(metaStore)) {
    nextMeta[k] = { ...v, dependencies: [...(v.dependencies ?? [])] }
  }

  const itemMap = new Map(items.map((i) => [i.id, i]))
  const changedTaskIds = new Set<string>()

  if (decision.kind === 'optimization') {
    const target = nextMeta[decision.taskId]
    if (target) {
      target.startDate = decision.targetStartDate
      changedTaskIds.add(decision.taskId)
    }
    return { nextMeta, changedTaskIds: Array.from(changedTaskIds) }
  }

  // Conflict cascade: shift target task and propagate to all downstream dependencies
  const targetMeta = nextMeta[decision.taskId]
  if (targetMeta) {
    targetMeta.startDate = decision.targetStartDate
    changedTaskIds.add(decision.taskId)
  }

  // Relax all dependencies forward until consistent
  for (let pass = 0; pass < items.length; pass++) {
    let anyMoved = false
    for (const item of items) {
      const m = nextMeta[item.id]
      if (!m) continue
      const curStart = dateToDayIndex(m.startDate)
      let required = curStart
      for (const dep of m.dependencies ?? []) {
        const predMeta = nextMeta[dep.predecessorId]
        const predItem = itemMap.get(dep.predecessorId)
        if (!predMeta || !predItem) continue
        const pStart = dateToDayIndex(predMeta.startDate)
        const pDur = predMeta.isMilestone ? 0 : Math.max(1, predMeta.durationDays)
        const req = requiredStartFromDependency(
          { startDay: pStart, endDay: pStart + pDur },
          m.isMilestone ? 0 : Math.max(1, m.durationDays),
          dep
        )
        if (req > required) required = req
      }
      if (required > curStart) {
        m.startDate = dayIndexToDate(required)
        changedTaskIds.add(item.id)
        anyMoved = true
      }
    }
    if (!anyMoved) break
  }

  return { nextMeta, changedTaskIds: Array.from(changedTaskIds) }
}
