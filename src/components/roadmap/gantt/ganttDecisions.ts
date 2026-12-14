import type { Task } from '../../../types/roadmap'
import { dateToDayIndex, dayIndexToDate } from './ganttDates'
import { requiredStartFromDependency } from './ganttHydration'
import type {
  GanttComputedTask,
  GanttDecision,
  GanttDependency,
  GanttMetaStore,
} from './ganttTypes'

/**
 * Pass 4: Detect Conflicts & Optimizations for "DÉCISIONS & VUE D'ENSEMBLE DES MODIFICATIONS"
 */
export function detectGanttDecisions(
  items: GanttComputedTask[],
  itemById: Map<string, GanttComputedTask>,
  successorsById: Map<string, Array<{ id: string; dep: GanttDependency }>>,
  childrenByParent: Map<string, Task[]>,
  dismissedDecisionIds: Set<string>
): GanttDecision[] {
  const decisions: GanttDecision[] = []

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

  return decisions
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
