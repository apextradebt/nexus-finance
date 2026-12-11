import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  GanttChart,
  ListChecks,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { roadmapApi, type ApiProjectBoard, type ApiTag } from '../../services/roadmapApi'
import { getUtilisateur } from '../../services/session'
import { getCardClass, getSubtleText } from './StyleClass'

type StatusKey = 'delayed' | 'in_progress' | 'todo' | 'verify' | 'unplanned' | 'done'
type GanttHorizon = 14 | 30 | 90

interface HomeTaskItem {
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

interface HomeProjectSectionProps {
  theme: 'light' | 'dark'
  onOpenProject?: (projectId: string, tab: 'roadmap' | 'gantt') => void
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function parseDateValue(value?: string | null): Date | null {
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

function formatShortFr(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function resolveStatusMeta(stackTitle: string): {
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
  if (
    norm.includes('verif') ||
    norm.includes('ce mois') ||
    norm.includes('this month')
  ) {
    return { key: 'verify', label: 'À vérifier', weight: 3 }
  }
  if (norm.includes('termin') || norm.includes('done')) {
    return { key: 'done', label: 'Terminé', weight: 5 }
  }
  return { key: 'unplanned', label: stackTitle || 'À planifier', weight: 4 }
}

function normalizeHexColor(color?: string): string {
  if (!color) return '#6366f1'
  return color.startsWith('#') ? color : `#${color}`
}

export default function HomeProjectSection({
  theme,
  onOpenProject,
}: HomeProjectSectionProps) {
  const isDark = theme === 'dark'
  const { projects, isLoadingProjects, setActiveProjectId, setActiveTab } = useRoadmap()

  const [boards, setBoards] = useState<ApiProjectBoard[]>([])
  const [isLoadingBoards, setIsLoadingBoards] = useState(false)
  const [scope, setScope] = useState<'mine' | 'all'>('mine')
  const [showDone, setShowDone] = useState(false)
  const [horizonDays, setHorizonDays] = useState<GanttHorizon>(30)
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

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
        projects.map((project) => roadmapApi.fetchProjectBoard(project.id))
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

  const [today] = useState(() => startOfDay(new Date()))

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
            !isDone &&
            (status.key === 'delayed' || (endDate !== null && endDate < today))

          const assignedUsers = card.assignedUsers ?? []
          const isAssignedToMe =
            userIdentifiers.size > 0 &&
            assignedUsers.some(
              (u) =>
                userIdentifiers.has(normalizeText(u.uid)) ||
                userIdentifiers.has(normalizeText(u.displayName))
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
    [allTasks]
  )
  const allOpenCount = useMemo(
    () => allTasks.filter((t) => !t.isDone).length,
    [allTasks]
  )

  const visibleTasks = useMemo(() => {
    return allTasks.filter((task) => {
      if (scope === 'mine' && !task.isAssignedToMe) return false
      if (!showDone && task.isDone) return false
      return true
    })
  }, [allTasks, scope, showDone])

  const summaryStats = useMemo(() => {
    const active = visibleTasks.filter((t) => !t.isDone)
    const overdue = active.filter((t) => t.isOverdue).length
    const inProgress = active.filter((t) => t.statusKey === 'in_progress').length
    const totalHours = active.reduce((sum, t) => sum + (t.estimatedHours ?? 0), 0)
    return {
      totalActive: active.length,
      overdue,
      inProgress,
      totalHours,
    }
  }, [visibleTasks])

  // Fenêtre temporelle du pseudo-Gantt
  const ganttWindow = useMemo(() => {
    const leadDays = horizonDays === 14 ? 2 : horizonDays === 30 ? 4 : 7
    const windowStart = addDays(today, -leadDays)
    const windowEnd = addDays(windowStart, horizonDays)
    const totalSpanMs = windowEnd.getTime() - windowStart.getTime()

    const tickStep = horizonDays === 14 ? 2 : horizonDays === 30 ? 5 : 15
    const ticks: { label: string; leftPct: number }[] = []
    for (let d = 0; d <= horizonDays; d += tickStep) {
      const tickDate = addDays(windowStart, d)
      ticks.push({
        label: formatShortFr(tickDate),
        leftPct: (d / horizonDays) * 100,
      })
    }

    const todayPct = Math.max(
      0,
      Math.min(100, ((today.getTime() - windowStart.getTime()) / totalSpanMs) * 100)
    )

    return { windowStart, windowEnd, totalSpanMs, ticks, todayPct }
  }, [horizonDays, today])

  const handleOpenTaskProject = useCallback(
    (projectId: string, tab: 'roadmap' | 'gantt') => {
      setActiveProjectId(projectId)
      setActiveTab(tab)
      onOpenProject?.(projectId, tab)
    },
    [onOpenProject, setActiveProjectId, setActiveTab]
  )

  const getStatusBadgeClass = (statusKey: StatusKey) => {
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

  const isLoading = isLoadingProjects || isLoadingBoards

  return (
    <div className="space-y-4">
      {/* Barre de résumé & filtres */}
      <div className={getCardClass(isDark)}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
              <ListChecks size={14} />
              <span>{summaryStats.totalActive} tâche(s) à faire</span>
            </div>

            {summaryStats.inProgress > 0 && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-sky-500/20 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                <FolderKanban size={13} />
                <span>{summaryStats.inProgress} en cours</span>
              </div>
            )}

            {summaryStats.overdue > 0 && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                <AlertTriangle size={13} />
                <span>{summaryStats.overdue} en retard</span>
              </div>
            )}

            {summaryStats.totalHours > 0 && (
              <div
                className={`flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-medium ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70 text-slate-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <Clock size={13} />
                <span>{summaryStats.totalHours} h estimées</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Mes tâches / Toutes */}
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 text-xs font-medium ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80'
                  : 'border-slate-200 bg-slate-100'
              }`}
            >
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  scope === 'mine'
                    ? isDark
                      ? 'bg-slate-900 text-indigo-300 shadow-xs font-semibold'
                      : 'bg-white text-indigo-600 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Mes tâches ({myTasksCount})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                  scope === 'all'
                    ? isDark
                      ? 'bg-slate-900 text-indigo-300 shadow-xs font-semibold'
                      : 'bg-white text-indigo-600 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Toutes ({allOpenCount})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowDone((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                showDone
                  ? isDark
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : isDark
                    ? 'border-slate-700 text-slate-400 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 size={13} />
              <span>Terminées</span>
            </button>

            <button
              type="button"
              onClick={() => setRefreshTick((n) => n + 1)}
              title="Rafraîchir les tâches"
              className={`inline-flex items-center justify-center rounded-xl border p-1.5 transition cursor-pointer ${
                isDark
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Corps principal : Liste ordonnée + Pseudo-Gantt */}
      {isLoading && boards.length === 0 ? (
        <div className={`${getCardClass(isDark)} flex flex-col items-center justify-center py-14`}>
          <Loader2 size={26} className="animate-spin text-indigo-500 mb-3" />
          <p className="text-sm font-semibold">Chargement de vos tâches projet...</p>
          <p className={`text-xs mt-1 ${getSubtleText(isDark)}`}>
            Synchronisation des tableaux Nextcloud Deck
          </p>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className={`${getCardClass(isDark)} flex flex-col items-center justify-center py-12 text-center`}>
          <CheckCircle2 size={36} className="text-emerald-500/70 mb-3" />
          <p className="text-sm font-bold">
            {scope === 'mine'
              ? 'Aucune tâche ne vous est assignée pour le moment'
              : 'Aucune tâche active dans vos projets'}
          </p>
          <p className={`text-xs mt-1 max-w-md ${getSubtleText(isDark)}`}>
            {scope === 'mine' && allOpenCount > 0
              ? `${allOpenCount} tâche(s) existent sur vos projets mais ne sont pas encore assignées à votre compte.`
              : 'Créez ou planifiez des tâches dans l’onglet Projet pour les voir apparaître ici dans l’ordre.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {scope === 'mine' && allOpenCount > 0 && (
              <button
                type="button"
                onClick={() => setScope('all')}
                className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
              >
                Voir toutes les tâches ({allOpenCount})
              </button>
            )}
            {projects[0] && (
              <button
                type="button"
                onClick={() => handleOpenTaskProject(projects[0].id, 'roadmap')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  isDark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Ouvrir l’espace Projet</span>
                <ArrowUpRight size={13} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* 1. Liste ordonnée des tâches à faire */}
          <div className={`${getCardClass(isDark)} xl:col-span-5 flex flex-col`}>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks size={17} className="text-indigo-500" />
                <div>
                  <h3 className="text-sm font-bold">
                    {scope === 'mine'
                      ? 'Mes tâches dans l’ordre'
                      : 'Tâches projet dans l’ordre'}
                  </h3>
                  <p className={`text-[11px] ${getSubtleText(isDark)}`}>
                    Priorisées par urgence, échéance et avancement
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {visibleTasks.length}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1 custom-scrollbar">
              {visibleTasks.map((task, idx) => {
                const isHovered = hoveredTaskId === task.id
                return (
                  <button
                    key={task.id}
                    type="button"
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                    onClick={() => handleOpenTaskProject(task.projectId, 'roadmap')}
                    className={`group w-full rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      isHovered
                        ? isDark
                          ? 'border-indigo-400/60 bg-indigo-950/35'
                          : 'border-indigo-300 bg-indigo-50/60 shadow-xs'
                        : isDark
                          ? 'border-slate-800 bg-slate-800/45 hover:border-slate-700'
                          : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-white'
                    } ${task.isDone ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          task.isOverdue
                            ? 'bg-rose-500 text-white'
                            : task.isDone
                              ? 'bg-emerald-500 text-white'
                              : isDark
                                ? 'bg-slate-700 text-slate-200'
                                : 'bg-slate-900 text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium truncate">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: task.projectColor }}
                            />
                            <span className={getSubtleText(isDark)}>
                              {task.projectName}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(
                              task.statusKey
                            )}`}
                          >
                            {task.statusLabel}
                          </span>
                        </div>

                        <p
                          className={`mt-1 text-xs font-semibold leading-snug ${
                            task.isDone ? 'line-through' : ''
                          }`}
                        >
                          {task.title}
                        </p>

                        <div
                          className={`mt-2 flex flex-wrap items-center gap-3 text-[11px] ${getSubtleText(
                            isDark
                          )}`}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} />
                            {task.hasExplicitDates && task.startDate && task.endDate
                              ? task.startDate.getTime() === task.endDate.getTime()
                                ? formatShortFr(task.endDate)
                                : `${formatShortFr(task.startDate)} → ${formatShortFr(task.endDate)}`
                              : 'Non planifiée'}
                          </span>
                          {task.estimatedHours ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} />
                              {task.estimatedHours} h
                            </span>
                          ) : null}
                          {task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag.id}
                              className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: `${normalizeHexColor(tag.color)}22`,
                                color: isDark ? '#e2e8f0' : '#334155',
                              }}
                            >
                              {tag.title}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Pseudo-Gantt personnel */}
          <div className={`${getCardClass(isDark)} xl:col-span-7 flex flex-col`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GanttChart size={17} className="text-indigo-500" />
                <div>
                  <h3 className="text-sm font-bold">
                    {scope === 'mine'
                      ? 'Pseudo-Gantt de mes tâches'
                      : 'Pseudo-Gantt des tâches'}
                  </h3>
                  <p className={`text-[11px] ${getSubtleText(isDark)}`}>
                    Projection chronologique • Cliquez sur une barre pour ouvrir le Gantt du projet
                  </p>
                </div>
              </div>

              {/* Sélecteur d'horizon */}
              <div
                className={`inline-flex items-center rounded-xl border p-0.5 text-[11px] font-medium ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80'
                    : 'border-slate-200 bg-slate-100'
                }`}
              >
                {([14, 30, 90] as GanttHorizon[]).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setHorizonDays(days)}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      horizonDays === days
                        ? isDark
                          ? 'bg-slate-900 text-indigo-300 font-semibold shadow-xs'
                          : 'bg-white text-indigo-600 font-semibold shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {days}j
                  </button>
                ))}
              </div>
            </div>

            {/* En-tête de la frise chronologique */}
            <div className="mb-2 flex items-center gap-3 px-1">
              <div className="w-36 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Tâche
              </div>
              <div className="relative flex-1 h-5">
                {ganttWindow.ticks.map((tick, i) => (
                  <span
                    key={`${tick.label}-${i}`}
                    style={{ left: `${tick.leftPct}%` }}
                    className="absolute top-0 -translate-x-1/2 text-[10px] font-medium text-slate-400 whitespace-nowrap"
                  >
                    {tick.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Pistes du pseudo-Gantt */}
            <div className="relative max-h-[430px] overflow-y-auto pr-1 custom-scrollbar space-y-2">
              {visibleTasks.map((task, idx) => {
                const isHovered = hoveredTaskId === task.id
                const effStart = task.startDate ?? today
                const effEnd =
                  task.endDate ??
                  addDays(
                    effStart,
                    task.estimatedHours
                      ? Math.max(1, Math.ceil(task.estimatedHours / 7))
                      : 2
                  )

                const durationDays = Math.max(
                  1,
                  Math.round((effEnd.getTime() - effStart.getTime()) / DAY_MS) + 1
                )

                const rawLeftPct =
                  ((effStart.getTime() - ganttWindow.windowStart.getTime()) /
                    ganttWindow.totalSpanMs) *
                  100
                const rawRightPct =
                  ((addDays(effEnd, 1).getTime() - ganttWindow.windowStart.getTime()) /
                    ganttWindow.totalSpanMs) *
                  100

                const isBeforeWindow = rawRightPct <= 0
                const isAfterWindow = rawLeftPct >= 100
                const clampedLeft = Math.max(0, Math.min(96, rawLeftPct))
                const clampedRight = Math.max(clampedLeft + 4, Math.min(100, rawRightPct))
                const barWidthPct = Math.max(4, clampedRight - clampedLeft)

                const barColor = task.isDone
                  ? '#10b981'
                  : task.isOverdue
                    ? '#f43f5e'
                    : task.projectColor

                return (
                  <div
                    key={task.id}
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                    onClick={() => handleOpenTaskProject(task.projectId, 'gantt')}
                    className={`flex items-center gap-3 rounded-xl px-2 py-2 transition cursor-pointer ${
                      isHovered
                        ? isDark
                          ? 'bg-indigo-950/35'
                          : 'bg-indigo-50/70'
                        : isDark
                          ? 'hover:bg-slate-800/50'
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Libellé gauche */}
                    <div className="w-36 shrink-0 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400">
                          #{idx + 1}
                        </span>
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: task.projectColor }}
                        />
                        <span className="truncate text-xs font-medium">
                          {task.title}
                        </span>
                      </div>
                      <p className={`truncate text-[10px] pl-5 ${getSubtleText(isDark)}`}>
                        {task.projectName}
                      </p>
                    </div>

                    {/* Rail de frise */}
                    <div
                      className={`relative h-8 flex-1 rounded-xl overflow-hidden border ${
                        isDark
                          ? 'border-slate-800 bg-slate-900/70'
                          : 'border-slate-100 bg-slate-50/90'
                      }`}
                    >
                      {/* Repères verticaux */}
                      {ganttWindow.ticks.map((tick, i) => (
                        <div
                          key={i}
                          style={{ left: `${tick.leftPct}%` }}
                          className={`absolute top-0 bottom-0 w-px ${
                            isDark ? 'bg-slate-800/80' : 'bg-slate-200/70'
                          }`}
                        />
                      ))}

                      {/* Ligne Aujourd'hui */}
                      <div
                        style={{ left: `${ganttWindow.todayPct}%` }}
                        title="Aujourd'hui"
                        className="absolute top-0 bottom-0 z-10 w-0.5 bg-rose-500/80"
                      />

                      {isBeforeWindow || isAfterWindow ? (
                        <div
                          className={`absolute inset-y-1 flex items-center px-2.5 text-[10px] font-medium ${
                            isBeforeWindow ? 'left-1' : 'right-1'
                          } ${getSubtleText(isDark)}`}
                        >
                          {isBeforeWindow
                            ? `← ${formatShortFr(effEnd)}`
                            : `${formatShortFr(effStart)} →`}
                        </div>
                      ) : (
                        <div
                          title={`${task.title} (${task.projectName}) • ${
                            task.hasExplicitDates
                              ? `${formatShortFr(effStart)} → ${formatShortFr(effEnd)} (${durationDays}j)`
                              : 'Dates non définies (estimation visuelle)'
                          }`}
                          style={{
                            left: `${clampedLeft}%`,
                            width: `${barWidthPct}%`,
                            backgroundColor: task.hasExplicitDates
                              ? barColor
                              : 'transparent',
                            borderColor: barColor,
                          }}
                          className={`absolute top-1.5 bottom-1.5 z-20 flex items-center justify-between rounded-lg px-2 text-[10px] font-semibold transition-all ${
                            task.hasExplicitDates
                              ? 'text-white shadow-xs'
                              : isDark
                                ? 'border border-dashed text-slate-200 bg-slate-800/80'
                                : 'border border-dashed text-slate-700 bg-white/90'
                          }`}
                        >
                          <span className="truncate">
                            {task.hasExplicitDates ? `${durationDays}j` : 'À planifier'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Légende */}
            <div
              className={`mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-[11px] ${
                isDark
                  ? 'border-slate-800 text-slate-400'
                  : 'border-slate-100 text-slate-500'
              }`}
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  En retard
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
                  Planifiée (couleur projet)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-indigo-400" />
                  À planifier
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-0.5 bg-rose-500" />
                  Aujourd’hui
                </span>
              </div>
              <span>Horizon : {horizonDays} jours</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
