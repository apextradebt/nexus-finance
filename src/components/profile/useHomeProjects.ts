import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRoadmap } from '../../context/RoadmapContext'
import { roadmapApi, type ApiProjectBoard, type ApiTag } from '../../services/roadmapApi'
import { getUtilisateur } from '../../services/session'

export type StatusKey = 'delayed' | 'in_progress' | 'todo' | 'verify' | 'unplanned' | 'done'
export type GanttHorizon = 14 | 30 | 90
export type TaskScope = 'mine' | 'all'

export interface HomeTaskItem {
  id: string
  projectId: string
  projectName: string
  projectColor: string
  title: string
  stackTitle: string
  statusKey: StatusKey
  statusLabel: string
  isDone: boolean
  isOverdue: boolean
  isAssignedToMe: boolean
  startDate: Date | null
  endDate: Date | null
  hasExplicitDates: boolean
  estimatedHours?: number
  order: number
  tags: ApiTag[]
}

export interface GanttWindow {
  windowStart: Date
  windowEnd: Date
  totalSpanMs: number
  ticks: { label: string; leftPct: number }[]
  todayPct: number
}

export interface HomeTasksSummary {
  totalActive: number
  overdue: number
  inProgress: number
  totalHours: number
}

export const DAY_MS = 24 * 60 * 60 * 1000

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function parseDateValue(value?: string | null): Date | null {
  if (!value || !value.trim()) return null
  const trimmed = value.trim()
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) {
    const year = Number(isoMatch[1])
    const month = Number(isoMatch[2]) - 1
    const day = Number(isoMatch[3])
    const d = new Date(year, month, day)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed)
}

export function formatShortFr(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

export function resolveStatusMeta(stackTitle: string): {
  key: StatusKey
  label: string
  weight: number
} {
  const norm = normalizeText(stackTitle)
  if (norm.includes('retard') || norm.includes('delay')) {
    return { key: 'delayed', label: 'En retard', weight: 0 }
  }
  if (
    norm.includes('en cours') ||
    norm.includes('development') ||
    norm.includes('cette semaine') ||
    norm.includes('this week')
  ) {
    return { key: 'in_progress', label: 'En cours', weight: 1 }
  }
  if (
    norm.includes('a faire') ||
    norm.includes('to do') ||
    norm.includes('semaine prochaine') ||
    norm.includes('next week')
  ) {
    return { key: 'todo', label: 'À faire', weight: 2 }
  }
  if (norm.includes('verif') || norm.includes('ce mois') || norm.includes('this month')) {
    return { key: 'verify', label: 'À vérifier', weight: 3 }
  }
  if (norm.includes('termin') || norm.includes('done')) {
    return { key: 'done', label: 'Terminé', weight: 5 }
  }
  return { key: 'unplanned', label: stackTitle || 'À planifier', weight: 4 }
}

export function normalizeHexColor(color?: string): string {
  if (!color) return '#6366f1'
  return color.startsWith('#') ? color : `#${color}`
}

export function getStatusBadgeClass(statusKey: StatusKey, isDark: boolean): string {
  switch (statusKey) {
    case 'delayed':
      return isDark
        ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
        : 'bg-rose-50 text-rose-700 border-rose-200'
    case 'in_progress':
      return isDark
        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
    case 'todo':
      return isDark
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        : 'bg-amber-50 text-amber-700 border-amber-200'
    case 'verify':
      return isDark
        ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
        : 'bg-sky-50 text-sky-700 border-sky-200'
    case 'done':
      return isDark
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
    default:
      return isDark
        ? 'bg-slate-800 text-slate-300 border-slate-700'
        : 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

export function useHomeProjects(
  onOpenProject?: (projectId: string, tab: 'roadmap' | 'gantt') => void,
) {
  const { projects, isLoadingProjects, setActiveProjectId, setActiveTab } = useRoadmap()

  const [boards, setBoards] = useState<ApiProjectBoard[]>([])
  const [isLoadingBoards, setIsLoadingBoards] = useState(false)
  const [scope, setScope] = useState<TaskScope>('mine')
  const [showDone, setShowDone] = useState(false)
  const [horizonDays, setHorizonDays] = useState<GanttHorizon>(30)
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [today] = useState(() => startOfDay(new Date()))

  const utilisateur = getUtilisateur()

  const userIdentifiers = useMemo(() => {
    const ids = new Set<string>()
    if (!utilisateur) return ids
    const add = (val?: string) => {
      if (val && val.trim()) ids.add(normalizeText(val))
    }
    add(utilisateur.sub)
    add(utilisateur.nom)
    add(utilisateur.email)
    if (utilisateur.prenom || utilisateur.nomFamille) {
      add(`${utilisateur.prenom ?? ''} ${utilisateur.nomFamille ?? ''}`)
    }
    return ids
  }, [utilisateur])

  useEffect(() => {
    let cancelled = false

    const loadBoards = async () => {
      if (projects.length === 0) {
        if (!cancelled) {
          setBoards([])
          setIsLoadingBoards(false)
        }
        return
      }

      if (!cancelled) setIsLoadingBoards(true)
      const results = await Promise.allSettled(
        projects.map((project) => roadmapApi.fetchProjectBoard(project.id)),
      )
      if (cancelled) return

      const loaded: ApiProjectBoard[] = []
      for (const result of results) {
        if (result.status === 'fulfilled') {
          loaded.push(result.value)
        }
      }
      setBoards(loaded)
      setIsLoadingBoards(false)
    }

    void loadBoards()

    return () => {
      cancelled = true
    }
  }, [projects, refreshTick])

  const allTasks = useMemo<HomeTaskItem[]>(() => {
    const items: HomeTaskItem[] = []
    const projectMap = new Map(projects.map((p) => [String(p.id), p]))

    for (const board of boards) {
      const projectId = String(board.projectId)
      const projectMeta = projectMap.get(projectId)
      const projectName = projectMeta?.name || board.title || `Projet #${projectId}`
      const projectColor = normalizeHexColor(projectMeta?.color || board.color)

      for (const stack of board.stacks ?? []) {
        const status = resolveStatusMeta(stack.title)
        const isDone = status.key === 'done'

        for (const card of stack.cards ?? []) {
          const parsedStart = parseDateValue(card.startDate)
          const parsedEnd = parseDateValue(card.endDate) ?? parseDateValue(card.duedate)
          const hasExplicitDates = Boolean(parsedStart || parsedEnd)

          let startDate = parsedStart
          let endDate = parsedEnd
          if (startDate && !endDate) {
            const durationDays = card.estimatedHours
              ? Math.max(1, Math.ceil(card.estimatedHours / 7))
              : 2
            endDate = addDays(startDate, durationDays)
          } else if (!startDate && endDate) {
            const durationDays = card.estimatedHours
              ? Math.max(1, Math.ceil(card.estimatedHours / 7))
              : 2
            startDate = addDays(endDate, -durationDays)
          } else if (startDate && endDate && endDate < startDate) {
            endDate = startDate
          }

          const isOverdue =
            !isDone && (status.key === 'delayed' || (endDate !== null && endDate < today))

          const assignedUsers = card.assignedUsers ?? []
          const isAssignedToMe =
            userIdentifiers.size > 0 &&
            assignedUsers.some(
              (u) =>
                userIdentifiers.has(normalizeText(u.uid)) ||
                userIdentifiers.has(normalizeText(u.displayName)),
            )

          items.push({
            id: `${projectId}-${card.id}`,
            projectId,
            projectName,
            projectColor,
            title: card.title,
            stackTitle: stack.title,
            statusKey: isOverdue ? 'delayed' : status.key,
            statusLabel: isOverdue ? 'En retard' : status.label,
            isDone,
            isOverdue,
            isAssignedToMe,
            startDate,
            endDate,
            hasExplicitDates,
            estimatedHours: card.estimatedHours,
            order: card.order ?? 0,
            tags: card.tags ?? [],
          })
        }
      }
    }

    const statusWeight: Record<StatusKey, number> = {
      delayed: 0,
      in_progress: 1,
      todo: 2,
      verify: 3,
      unplanned: 4,
      done: 5,
    }

    items.sort((a, b) => {
      if (a.isDone !== b.isDone) return a.isDone ? 1 : -1
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1
      const aTime = (a.startDate ?? a.endDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const bTime = (b.startDate ?? b.endDate)?.getTime() ?? Number.MAX_SAFE_INTEGER
      if (aTime !== bTime) return aTime - bTime
      const wDiff = statusWeight[a.statusKey] - statusWeight[b.statusKey]
      if (wDiff !== 0) return wDiff
      return a.order - b.order
    })

    return items
  }, [boards, projects, today, userIdentifiers])

  const myTasksCount = useMemo(
    () => allTasks.filter((t) => t.isAssignedToMe && !t.isDone).length,
    [allTasks],
  )
  const allOpenCount = useMemo(() => allTasks.filter((t) => !t.isDone).length, [allTasks])

  const visibleTasks = useMemo(
    () =>
      allTasks.filter((task) => {
        if (scope === 'mine' && !task.isAssignedToMe) return false
        if (!showDone && task.isDone) return false
        return true
      }),
    [allTasks, scope, showDone],
  )

  const summaryStats = useMemo<HomeTasksSummary>(() => {
    const active = visibleTasks.filter((t) => !t.isDone)
    return {
      totalActive: active.length,
      overdue: active.filter((t) => t.isOverdue).length,
      inProgress: active.filter((t) => t.statusKey === 'in_progress').length,
      totalHours: active.reduce((sum, t) => sum + (t.estimatedHours ?? 0), 0),
    }
  }, [visibleTasks])

  const ganttWindow = useMemo<GanttWindow>(() => {
    const leadDays = horizonDays === 14 ? 2 : horizonDays === 30 ? 4 : 7
    const windowStart = addDays(today, -leadDays)
    const windowEnd = addDays(windowStart, horizonDays)
    const totalSpanMs = windowEnd.getTime() - windowStart.getTime()

    const tickStep = horizonDays === 14 ? 2 : horizonDays === 30 ? 5 : 15
    const ticks: { label: string; leftPct: number }[] = []
    for (let d = 0; d <= horizonDays; d += tickStep) {
      ticks.push({
        label: formatShortFr(addDays(windowStart, d)),
        leftPct: (d / horizonDays) * 100,
      })
    }

    const todayPct = Math.max(
      0,
      Math.min(100, ((today.getTime() - windowStart.getTime()) / totalSpanMs) * 100),
    )

    return { windowStart, windowEnd, totalSpanMs, ticks, todayPct }
  }, [horizonDays, today])

  const handleOpenTaskProject = useCallback(
    (projectId: string, tab: 'roadmap' | 'gantt') => {
      setActiveProjectId(projectId)
      setActiveTab(tab)
      onOpenProject?.(projectId, tab)
    },
    [onOpenProject, setActiveProjectId, setActiveTab],
  )

  const refresh = useCallback(() => setRefreshTick((n) => n + 1), [])

  return {
    projects,
    boards,
    today,
    isLoading: isLoadingProjects || isLoadingBoards,
    scope,
    setScope,
    showDone,
    setShowDone,
    horizonDays,
    setHorizonDays,
    hoveredTaskId,
    setHoveredTaskId,
    myTasksCount,
    allOpenCount,
    visibleTasks,
    summaryStats,
    ganttWindow,
    handleOpenTaskProject,
    refresh,
  }
}
