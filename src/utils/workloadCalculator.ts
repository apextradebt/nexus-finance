import type { Task } from '../types/roadmap'
import type { CompanyMember } from '../types/user'

export type WorkloadStatus = 'overload' | 'underload' | 'balanced'

export interface MemberWorkloadReport {
  memberId: string
  parallelTasks: number
  maxParallelTasks: number
  weeklyHours: number
  capacityWeeklyHours: number
  utilizationPct: number
  status: WorkloadStatus
  reasons: string[]
}

const MS_PER_DAY = 86_400_000

function parseDayIndex(iso?: string | null): number | null {
  if (!iso) return null
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return null
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY)
}

function getTaskSpan(task: {
  startDate?: string
  endDate?: string
  dueDateIso?: string | null
}): { start: number; end: number; days: number } {
  const today = Math.floor(Date.now() / MS_PER_DAY)
  const s = parseDayIndex(task.startDate)
  const e = parseDayIndex(task.endDate ?? task.dueDateIso)

  if (s !== null && e !== null) {
    const start = Math.min(s, e)
    const end = Math.max(s, e)
    return { start, end, days: Math.max(1, end - start + 1) }
  }
  if (s !== null) return { start: s, end: s + 2, days: 3 }
  if (e !== null) return { start: e - 2, end: e, days: 3 }
  return { start: today, end: today + 2, days: 3 }
}

function spansOverlap(
  a: { start: number; end: number },
  b: { start: number; end: number },
): boolean {
  return a.start <= b.end && b.start <= a.end
}

/**
 * Calcule la charge de travail d'un membre sur la fenêtre temporelle de la tâche courante :
 * - Nombre de tâches non terminées qui se chevauchent (vs maxTachesParalleles)
 * - Heures / semaine équivalentes (vs heuresParSemaine)
 */
export function computeMemberWorkload(
  member: CompanyMember,
  allTasks: Task[],
  editingTask: {
    id: string
    startDate?: string
    endDate?: string
    estimatedHours?: number
    assigneeIds: string[]
    columnId: string
  },
): MemberWorkloadReport {
  const capacityWeeklyHours = Math.max(1, member.heuresParSemaine || 35)
  const workDaysPerWeek = Math.min(7, Math.max(1, member.joursTravail || 5))
  const maxParallelTasks = Math.max(1, member.maxTachesParalleles || 3)
  const dailyCapacity = capacityWeeklyHours / workDaysPerWeek

  const targetSpan = getTaskSpan(editingTask)

  // Construire la liste des tâches actives assignées à ce membre (incluant le brouillon courant si assigné)
  const memberTasks: Array<{
    id: string
    span: { start: number; end: number; days: number }
    estimatedHours: number
  }> = []

  const memberKey = member.identifiant.toLowerCase()

  for (const t of allTasks) {
    if (t.id === editingTask.id) continue
    if (t.columnId === 'done') continue
    const isAssigned = t.assigneeIds.some(
      (id) => id.toLowerCase() === memberKey || id.toLowerCase() === member.id.toLowerCase(),
    )
    if (!isAssigned) continue
    const span = getTaskSpan(t)
    const hours =
      typeof t.estimatedHours === 'number' && t.estimatedHours > 0
        ? t.estimatedHours
        : span.days * dailyCapacity * 0.5
    memberTasks.push({ id: t.id, span, estimatedHours: hours })
  }

  const assignedToEditing =
    editingTask.columnId !== 'done' &&
    editingTask.assigneeIds.some(
      (id) => id.toLowerCase() === memberKey || id.toLowerCase() === member.id.toLowerCase(),
    )

  if (assignedToEditing) {
    const hours =
      typeof editingTask.estimatedHours === 'number' && editingTask.estimatedHours > 0
        ? editingTask.estimatedHours
        : targetSpan.days * dailyCapacity * 0.5
    memberTasks.push({ id: editingTask.id, span: targetSpan, estimatedHours: hours })
  }

  // Filtrer les tâches qui chevauchent la période de la tâche courante
  const overlapping = memberTasks.filter((t) => spansOverlap(t.span, targetSpan))
  const parallelTasks = overlapping.length

  // Calcul des heures/semaine estimées sur la période de chevauchement
  const dailyHoursSum = overlapping.reduce(
    (sum, t) => sum + t.estimatedHours / Math.max(1, t.span.days),
    0,
  )
  const weeklyHours = Math.round(dailyHoursSum * workDaysPerWeek * 10) / 10
  const utilizationPct = Math.round((weeklyHours / capacityWeeklyHours) * 100)

  const reasons: string[] = []
  const isOverParallel = parallelTasks > maxParallelTasks
  const isOverHours = weeklyHours > capacityWeeklyHours

  if (isOverParallel) {
    reasons.push(`${parallelTasks}/${maxParallelTasks} tâches en parallèle`)
  }
  if (isOverHours) {
    reasons.push(`${weeklyHours}h/${capacityWeeklyHours}h par semaine`)
  }

  let status: WorkloadStatus = 'balanced'
  if (isOverParallel || isOverHours) {
    status = 'overload'
  } else if (parallelTasks === 0 || utilizationPct < 40) {
    status = 'underload'
    if (parallelTasks === 0) {
      reasons.push('Aucune tâche sur cette période')
    } else {
      reasons.push(`Charge faible (${utilizationPct}% de ${capacityWeeklyHours}h/sem)`)
    }
  }

  return {
    memberId: member.id,
    parallelTasks,
    maxParallelTasks,
    weeklyHours,
    capacityWeeklyHours,
    utilizationPct,
    status,
    reasons,
  }
}
