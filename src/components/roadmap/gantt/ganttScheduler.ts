import type { Task, TeamMember } from '../../../types/roadmap'
import { dateToDayIndex, dayIndexToDate, todayIsoDate } from './ganttDates'
import { detectGanttDecisions } from './ganttDecisions'
import {
  defaultProgressFromColumn,
  defaultStatus,
  requiredStartFromDependency,
} from './ganttHydration'
import type {
  GanttComputedTask,
  GanttDecision,
  GanttDependency,
  GanttMetaStore,
} from './ganttTypes'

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

  // Pass 4: Detect Conflicts & Optimizations
  const decisions = detectGanttDecisions(
    items,
    itemById,
    successorsById,
    childrenByParent,
    dismissedDecisionIds
  )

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
