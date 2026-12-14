import type { Task, TeamMember } from '../../../types/roadmap'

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
