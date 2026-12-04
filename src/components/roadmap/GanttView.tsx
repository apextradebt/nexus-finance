import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Undo2,
  Redo2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Route,
  Layers,
  Euro,
  FlaskConical,
  CornerDownRight,
  Plus,
  Sparkles,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarClock,
} from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import {
  addDaysIso,
  applyGanttDecision,
  computeGanttModel,
  dateToDayIndex,
  dayIndexToDate,
  formatCurrencyHT,
  getIsoWeekNumber,
  hydrateGanttMetaFromTasks,
  loadGanttMeta,
  saveGanttMeta,
  todayIsoDate,
  type GanttComputedTask,
  type GanttDecision,
  type GanttMetaStore,
  type GanttTaskMeta,
  type GanttZoomMode,
} from './gantt/ganttEngine'
import { GanttTaskModal } from './gantt/GanttTaskModal'

interface GanttViewProps {
  theme?: 'light' | 'dark'
}

const ROW_HEIGHT = 48
const HEADER_HEIGHT = 40

const AVATAR_TONES = [
  'bg-blue-600 text-white',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function getAvatarTone(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_TONES[h % AVATAR_TONES.length]
}

interface TimelineColumn {
  key: string
  label: string
  startDay: number
  endDay: number // exclusive
}

function buildTimelineColumns(
  startDay: number,
  endDay: number,
  zoom: GanttZoomMode
): TimelineColumn[] {
  const cols: TimelineColumn[] = []

  if (zoom === 'day') {
    const fmt = new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })
    for (let d = startDay; d < endDay; d++) {
      const label = fmt.format(new Date(d * 86_400_000)).replace('.', '')
      cols.push({ key: `d-${d}`, label: label.toUpperCase(), startDay: d, endDay: d + 1 })
    }
    return cols
  }

  if (zoom === 'month') {
    // Align to Monday of the starting week
    const startDt = new Date(startDay * 86_400_000)
    const dow = startDt.getUTCDay() || 7 // Mon=1..Sun=7
    let cursor = startDay - (dow - 1)
    while (cursor < endDay) {
      const { week, year, monthShort } = getIsoWeekNumber(cursor + 3)
      cols.push({
        key: `w-${cursor}`,
        label: `S${week} · ${monthShort} ${year}`,
        startDay: cursor,
        endDay: cursor + 7,
      })
      cursor += 7
    }
    return cols
  }

  // zoom === 'year' -> monthly columns spanning full year range
  const sDt = new Date(startDay * 86_400_000)
  let year = sDt.getUTCFullYear()
  let month = sDt.getUTCMonth()
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

  while (true) {
    const mStart = Math.floor(Date.UTC(year, month, 1) / 86_400_000)
    const mEnd = Math.floor(Date.UTC(year, month + 1, 1) / 86_400_000)
    cols.push({
      key: `m-${year}-${month}`,
      label: fmt.format(new Date(Date.UTC(year, month, 15))).replace('.', '').toUpperCase(),
      startDay: mStart,
      endDay: mEnd,
    })
    if (mEnd >= endDay && cols.length >= 12) break
    month++
    if (month > 11) {
      month = 0
      year++
    }
  }
  return cols
}

export const GanttView: React.FC<GanttViewProps> = ({ theme = 'light' }) => {
  const {
    activeProject,
    activeProjectTasks,
    teamMembers,
    isLoadingBoard,
    createTask,
    updateTask,
    setEditingTask,
    setIsNewTaskModalOpen,
  } = useRoadmap()

  const isDark = theme === 'dark'
  const projectId = activeProject?.id ?? ''

  const [metaStore, setMetaStore] = useState<GanttMetaStore>({})
  const [undoStack, setUndoStack] = useState<GanttMetaStore[]>([])
  const [redoStack, setRedoStack] = useState<GanttMetaStore[]>([])
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set())

  const [zoomMode, setZoomMode] = useState<GanttZoomMode>('month')
  const [showCriticalPath, setShowCriticalPath] = useState(true)
  const [showBaseline, setShowBaseline] = useState(false)
  const [showCosts, setShowCosts] = useState(true)
  const [showTaskTable, setShowTaskTable] = useState(true)
  const [showDecisions, setShowDecisions] = useState(false)
  const [expandedSubtaskParents, setExpandedSubtaskParents] = useState<Set<string>>(
    () => new Set(),
  )
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [editingGanttItem, setEditingGanttItem] =
    useState<GanttComputedTask | null>(null)
  const [isSeedingDemo, setIsSeedingDemo] = useState(false)

  // Drag / resize state
  const [dragState, setDragState] = useState<{
    taskId: string
    mode: 'move' | 'resize'
    originX: number
    initialStartDay: number
    initialDuration: number
    deltaDays: number
  } | null>(null)

  const timelineScrollRef = useRef<HTMLDivElement>(null)

  // Load & hydrate Gantt metadata whenever project or Nextcloud tasks change
  useEffect(() => {
    if (!projectId) {
      setMetaStore({})
      return
    }
    const stored = loadGanttMeta(projectId)
    const { meta, changed } = hydrateGanttMetaFromTasks(
      activeProjectTasks,
      stored
    )
    setMetaStore(meta)
    if (changed) {
      saveGanttMeta(projectId, meta)
    }
  }, [projectId, activeProjectTasks])

  // Reset undo/redo when switching project
  useEffect(() => {
    setUndoStack([])
    setRedoStack([])
    setDismissedIds(new Set())
    setSelectedTaskId(null)
  }, [projectId])

  const commitMetaChange = useCallback(
    (
      nextMeta: GanttMetaStore,
      syncTaskIds: string[] = [],
      pushUndo = true
    ) => {
      if (!projectId) return
      if (pushUndo) {
        setUndoStack((prev) => [...prev.slice(-24), metaStore])
        setRedoStack([])
      }
      setMetaStore(nextMeta)
      saveGanttMeta(projectId, nextMeta)

      // Persist updated start & end dates back to Nextcloud Deck + .tasks-meta.json!
      if (syncTaskIds.length > 0) {
        const taskMap = new Map(activeProjectTasks.map((t) => [t.id, t]))
        for (const tid of syncTaskIds) {
          const orig = taskMap.get(tid)
          const m = nextMeta[tid]
          if (!orig || !m) continue
          const endDateStr = addDaysIso(
            m.startDate,
            m.isMilestone ? 0 : Math.max(0, m.durationDays - 1),
          )
          const endIso = `${endDateStr}T12:00:00.000Z`
          if (orig.startDate !== m.startDate || orig.endDate !== endDateStr || orig.dueDateIso !== endIso) {
            void updateTask({
              ...orig,
              startDate: m.startDate,
              endDate: endDateStr,
              dueDateIso: endIso,
            })
          }
        }
      }
    },
    [activeProjectTasks, metaStore, projectId, updateTask]
  )

  const handleUndo = () => {
    if (undoStack.length === 0) return
    const previous = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    setRedoStack((prev) => [...prev, metaStore])
    setMetaStore(previous)
    if (projectId) saveGanttMeta(projectId, previous)
  }

  const handleRedo = () => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setRedoStack((prev) => prev.slice(0, -1))
    setUndoStack((prev) => [...prev, metaStore])
    setMetaStore(next)
    if (projectId) saveGanttMeta(projectId, next)
  }

  // Apply live drag preview on top of metaStore
  const effectiveMeta = useMemo(() => {
    if (!dragState || dragState.deltaDays === 0) return metaStore
    const cur = metaStore[dragState.taskId]
    if (!cur) return metaStore
    if (dragState.mode === 'move') {
      return {
        ...metaStore,
        [dragState.taskId]: {
          ...cur,
          startDate: dayIndexToDate(dragState.initialStartDay + dragState.deltaDays),
        },
      }
    }
    return {
      ...metaStore,
      [dragState.taskId]: {
        ...cur,
        durationDays: Math.max(1, dragState.initialDuration + dragState.deltaDays),
      },
    }
  }, [dragState, metaStore])

  const model = useMemo(
    () =>
      computeGanttModel(
        activeProjectTasks,
        effectiveMeta,
        teamMembers,
        dismissedIds
      ),
    [activeProjectTasks, effectiveMeta, teamMembers, dismissedIds]
  )

  const selectedItem = useMemo(
    () =>
      model.items.find((i) => i.id === selectedTaskId) ?? model.items[0] ?? null,
    [model.items, selectedTaskId]
  )

  // Timeline geometry
  const pxPerDay = zoomMode === 'day' ? 46 : zoomMode === 'month' ? 28 : 5.5
  const todayDay = dateToDayIndex(todayIsoDate())

  const { columns, timelineStartDay, totalTimelineWidth } = useMemo(() => {
    const padBefore = zoomMode === 'day' ? 3 : zoomMode === 'month' ? 4 : 30
    const padAfter = zoomMode === 'day' ? 7 : zoomMode === 'month' ? 10 : 120
    const minD = Math.min(model.projectStartDay, todayDay) - padBefore
    const maxD = Math.max(model.projectEndDay, todayDay) + padAfter
    const cols = buildTimelineColumns(minD, maxD, zoomMode)
    const startD = cols[0]?.startDay ?? minD
    const endD = cols[cols.length - 1]?.endDay ?? maxD
    return {
      columns: cols,
      timelineStartDay: startD,
      totalTimelineWidth: Math.max(620, Math.round((endD - startD) * pxPerDay)),
    }
  }, [model.projectEndDay, model.projectStartDay, pxPerDay, todayDay, zoomMode])

  const dayToX = useCallback(
    (day: number) => Math.round((day - timelineStartDay) * pxPerDay),
    [pxPerDay, timelineStartDay]
  )

  // Pointer listeners for bar drag & resize
  useEffect(() => {
    if (!dragState) return

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.originX
      const deltaDays = Math.round(dx / pxPerDay)
      setDragState((prev) => (prev ? { ...prev, deltaDays } : null))
    }

    const onPointerUp = () => {
      setDragState((current) => {
        if (current && current.deltaDays !== 0) {
          const orig = metaStore[current.taskId]
          if (orig) {
            const updated: GanttTaskMeta =
              current.mode === 'move'
                ? {
                    ...orig,
                    startDate: dayIndexToDate(
                      current.initialStartDay + current.deltaDays
                    ),
                  }
                : {
                    ...orig,
                    durationDays: Math.max(
                      1,
                      current.initialDuration + current.deltaDays
                    ),
                  }
            commitMetaChange(
              { ...metaStore, [current.taskId]: updated },
              [current.taskId],
              true
            )
          }
        }
        return null
      })
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [commitMetaChange, dragState, metaStore, pxPerDay])

  // Decision handlers ("Oui" / "Non")
  const handleAcceptDecision = (decision: GanttDecision) => {
    const { nextMeta, changedTaskIds } = applyGanttDecision(
      decision,
      model.items,
      metaStore
    )
    commitMetaChange(nextMeta, changedTaskIds, true)
  }

  const handleRejectDecision = (decision: GanttDecision) => {
    if (
      decision.kind === 'conflict' &&
      decision.predecessorId &&
      decision.revertPredecessorStartDate &&
      metaStore[decision.predecessorId]
    ) {
      // Revert the offending predecessor shift cleanly
      const predMeta = metaStore[decision.predecessorId]
      commitMetaChange(
        {
          ...metaStore,
          [decision.predecessorId]: {
            ...predMeta,
            startDate: decision.revertPredecessorStartDate,
          },
        },
        [decision.predecessorId],
        true
      )
      return
    }
    setDismissedIds((prev) => new Set(prev).add(decision.id))
  }

  // "Simuler décalage (+2 j)" button in footer
  const handleSimulateDelay = () => {
    if (!selectedItem) return
    const cur = metaStore[selectedItem.id]
    if (!cur) return
    const nextStart = addDaysIso(cur.startDate, 2)
    commitMetaChange(
      {
        ...metaStore,
        [selectedItem.id]: {
          ...cur,
          startDate: nextStart,
        },
      },
      [selectedItem.id],
      true
    )
  }

  // Snapshot current schedule as new Baseline
  const handleSnapshotBaseline = () => {
    const nextMeta: GanttMetaStore = {}
    for (const item of model.items) {
      const cur = metaStore[item.id]
      if (!cur) continue
      nextMeta[item.id] = {
        ...cur,
        baselineStart: item.startDate,
        baselineEnd: item.endDate,
      }
    }
    commitMetaChange(nextMeta, [], true)
  }

  const handleSaveTaskModal = (
    taskId: string,
    patch: Partial<GanttTaskMeta>
  ) => {
    const cur = metaStore[taskId]
    if (!cur) return
    const updated = { ...cur, ...patch }
    commitMetaChange({ ...metaStore, [taskId]: updated }, [taskId], true)
  }

  // Helper to seed a full 7-task realistic planning directly into Nextcloud Deck when a project is empty
  const handleGenerateSamplePlanning = async () => {
    if (!activeProject || isSeedingDemo) return
    setIsSeedingDemo(true)
    try {
      const baseDay = todayDay - 10
      const d = (offset: number) => dayIndexToDate(baseDay + offset)

      const t1 = await createTask('Analyse', 'done', 'Cadrage fonctionnel et spécifications', `${d(4)}T12:00:00.000Z`)
      const t2 = await createTask('Conception', 'done', 'Architecture technique et maquettes', `${d(8)}T12:00:00.000Z`)
      const t3 = await createTask('Développement', 'this_week', 'Développement global du produit', `${d(15)}T12:00:00.000Z`)
      const t3a = await createTask('Interface', 'this_week', 'Écrans React et composants UI', `${d(13)}T12:00:00.000Z`)
      const t3b = await createTask('Serveur', 'this_week', 'API NestJS et synchronisation Nextcloud', `${d(15)}T12:00:00.000Z`)
      const t4 = await createTask('Tests', 'next_week', 'Recette fonctionnelle et tests e2e', `${d(18)}T12:00:00.000Z`)
      const t5 = await createTask('Livraison', 'next_week', 'Jalon de mise en production', `${d(18)}T12:00:00.000Z`)

      const nextMeta: GanttMetaStore = { ...metaStore }
      if (t1) {
        nextMeta[t1.id] = {
          code: '1.1',
          startDate: d(0),
          durationDays: 4,
          parentId: null,
          dependencies: [],
          progress: 100,
          costInternalHT: 1320,
          costBilledHT: 2040,
          workMode: 'Travail fixe',
          baselineStart: d(0),
          baselineEnd: d(4),
        }
      }
      if (t2) {
        nextMeta[t2.id] = {
          code: '1.2',
          startDate: d(4),
          durationDays: 4,
          parentId: null,
          dependencies: t1 ? [{ predecessorId: t1.id, type: 'FS', lagDays: 0 }] : [],
          progress: 100,
          costInternalHT: 1760,
          costBilledHT: 2720,
          workMode: 'Travail fixe',
          baselineStart: d(4),
          baselineEnd: d(8),
        }
      }
      if (t3) {
        nextMeta[t3.id] = {
          code: '1.3',
          startDate: d(8),
          durationDays: 7,
          parentId: null,
          dependencies: t2 ? [{ predecessorId: t2.id, type: 'FS', lagDays: 0 }] : [],
          progress: 62,
          costInternalHT: 4620,
          costBilledHT: 7160,
          workMode: 'Travail fixe',
          baselineStart: d(8),
          baselineEnd: d(15),
        }
      }
      if (t3a && t3) {
        nextMeta[t3a.id] = {
          code: '1.3.1',
          startDate: d(9),
          durationDays: 4,
          parentId: t3.id,
          dependencies: [],
          progress: 80,
          costInternalHT: 2100,
          costBilledHT: 3250,
          workMode: 'Travail fixe',
          baselineStart: d(9),
          baselineEnd: d(13),
        }
      }
      if (t3b && t3) {
        nextMeta[t3b.id] = {
          code: '1.3.2',
          startDate: d(10),
          durationDays: 5,
          parentId: t3.id,
          dependencies: [],
          progress: 55,
          costInternalHT: 2520,
          costBilledHT: 3910,
          workMode: 'Travail fixe',
          baselineStart: d(10),
          baselineEnd: d(15),
        }
      }
      if (t4 && t3) {
        nextMeta[t4.id] = {
          code: '1.4',
          startDate: d(15),
          durationDays: 3,
          parentId: null,
          dependencies: [{ predecessorId: t3.id, type: 'FS', lagDays: 0 }],
          progress: 0,
          costInternalHT: 710,
          costBilledHT: 1100,
          workMode: 'Travail fixe',
          baselineStart: d(15),
          baselineEnd: d(18),
        }
      }
      if (t5 && t4) {
        nextMeta[t5.id] = {
          code: '1.5',
          startDate: d(18),
          durationDays: 0,
          isMilestone: true,
          parentId: null,
          dependencies: [{ predecessorId: t4.id, type: 'FS', lagDays: 0 }],
          progress: 0,
          costInternalHT: 0,
          costBilledHT: 0,
          workMode: 'Travail fixe',
          baselineStart: d(18),
          baselineEnd: d(18),
        }
      }

      if (projectId) {
        setMetaStore(nextMeta)
        saveGanttMeta(projectId, nextMeta)
      }
    } finally {
      setIsSeedingDemo(false)
    }
  }

  const conflictCount = model.decisions.filter((d) => d.kind === 'conflict').length
  const optimizationCount = model.decisions.filter(
    (d) => d.kind === 'optimization'
  ).length

  const toggleSubtaskExpand = (taskId: string) => {
    setExpandedSubtaskParents((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })
  }

  // Lignes affichées dans le Gantt : tâches principales + sous-tâches déroulées
  type GanttDisplayRow =
    | { kind: 'task'; item: GanttComputedTask }
    | {
        kind: 'subtask'
        parent: GanttComputedTask
        subtask: NonNullable<GanttComputedTask['task']['subtasks']>[number]
        subIndex: number
        startDay: number
        endDay: number
        durationDays: number
      }

  const displayRows: GanttDisplayRow[] = useMemo(() => {
    const rows: GanttDisplayRow[] = []
    for (const item of model.items) {
      rows.push({ kind: 'task', item })
      const subs = item.task.subtasks ?? []
      if (subs.length > 0 && expandedSubtaskParents.has(item.id)) {
        subs.forEach((sub, subIdx) => {
          const sDay = sub.startDate ? dateToDayIndex(sub.startDate) : item.startDay
          const eDayRaw = sub.endDate ? dateToDayIndex(sub.endDate) + 1 : item.endDay
          const eDay = Math.max(sDay + 1, eDayRaw)
          rows.push({
            kind: 'subtask',
            parent: item,
            subtask: sub,
            subIndex: subIdx,
            startDay: sDay,
            endDay: eDay,
            durationDays: Math.max(1, eDay - sDay),
          })
        })
      }
    }
    return rows
  }, [expandedSubtaskParents, model.items])

  const rowIndexMap = useMemo(() => {
    const map = new Map<string, number>()
    displayRows.forEach((row, idx) => {
      if (row.kind === 'task') map.set(row.item.id, idx)
    })
    return map
  }, [displayRows])

  const todayX = dayToX(todayDay)

  const scrollTimelineToX = useCallback((targetX: number) => {
    const el = timelineScrollRef.current
    if (!el) return
    el.scrollTo({
      left: Math.max(0, targetX - 120),
      behavior: 'smooth',
    })
  }, [])

  // Auto-centre la timeline sur la première tâche (ou aujourd'hui) à l'ouverture / changement de zoom
  useEffect(() => {
    const el = timelineScrollRef.current
    if (!el || model.items.length === 0) return
    const firstStartDay = model.items.reduce(
      (min, item) => Math.min(min, item.startDay),
      model.items[0].startDay,
    )
    const targetX = dayToX(firstStartDay)
    el.scrollLeft = Math.max(0, targetX - 80)
  }, [projectId, zoomMode, model.items.length, dayToX])

  const getStatusBadgeClass = (status: GanttComputedTask['status']) => {
    switch (status) {
      case 'Terminé':
        return isDark
          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'En cours':
        return isDark
          ? 'bg-indigo-950/70 text-indigo-300 border-indigo-800/70'
          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
      case 'Jalon':
        return isDark
          ? 'bg-rose-950/70 text-rose-300 border-rose-800/70'
          : 'bg-rose-50 text-rose-600 border-rose-200'
      default:
        return isDark
          ? 'bg-slate-800 text-slate-300 border-slate-700'
          : 'bg-slate-100 text-slate-600 border-slate-200'
    }
  }

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 min-w-0 w-full rounded-3xl border overflow-hidden backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/70 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/95 border-slate-200/80 text-slate-800 shadow-[0_4px_24px_rgba(15,23,42,0.06)]'
      }`}
    >
      {/* 1. TOP TOOLBAR */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b shrink-0 ${
          isDark ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setShowTaskTable((v) => !v)}
            title={showTaskTable ? 'Masquer la liste des tâches' : 'Afficher la liste des tâches'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showTaskTable ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
            <span className="hidden sm:inline">{showTaskTable ? 'Masquer liste' : 'Afficher liste'}</span>
          </button>

          <h2 className="text-sm sm:text-base font-bold tracking-tight">
            Diagramme de Gantt
          </h2>
          <button
            type="button"
            onClick={handleSnapshotBaseline}
            title="Cliquer pour enregistrer le planning actuel comme nouvelle Baseline"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers size={11} className="opacity-70" />
            <span>Baseline : Planning initial</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Bouton Aujourd'hui */}
          <button
            type="button"
            onClick={() => scrollTimelineToX(todayX)}
            title="Recentrer la timeline sur aujourd'hui"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarClock size={13} className="text-rose-500" />
            <span className="hidden sm:inline">Auj.</span>
          </button>
          {/* Undo / Redo */}
          <div
            className={`inline-flex items-center rounded-full border p-0.5 ${
              isDark
                ? 'bg-slate-800/80 border-slate-700'
                : 'bg-white border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Annuler (Undo)"
              className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Undo2 size={13} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Rétablir (Redo)"
              className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
            >
              <Redo2 size={13} />
            </button>
          </div>

          {/* Zoom selector: Jour / Mois / Année */}
          <div className="relative inline-flex items-center">
            <span className="pointer-events-none absolute left-3 text-xs text-slate-400">
              Vue :
            </span>
            <select
              aria-label="Échelle de temps du diagramme de Gantt"
              value={zoomMode}
              onChange={(e) => setZoomMode(e.target.value as GanttZoomMode)}
              className={`appearance-none pl-12 pr-7 py-1.5 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-800'
              }`}
            >
              <option value="day">Jour</option>
              <option value="month">Mois</option>
              <option value="year">Année</option>
            </select>
            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2.5 text-slate-400"
            />
          </div>

          {/* Chemin critique toggle */}
          <button
            type="button"
            onClick={() => setShowCriticalPath((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              showCriticalPath
                ? isDark
                  ? 'bg-rose-950/70 border-rose-700/80 text-rose-300 shadow-xs'
                  : 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs'
                : isDark
                  ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Route size={13} />
            <span>Chemin critique</span>
          </button>

          {/* Baseline toggle */}
          <button
            type="button"
            onClick={() => setShowBaseline((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              showBaseline
                ? isDark
                  ? 'bg-indigo-950/70 border-indigo-700 text-indigo-300'
                  : 'bg-indigo-50 border-indigo-300 text-indigo-700'
                : isDark
                  ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers size={13} />
            <span>Baseline</span>
          </button>

          {/* Coûts HT toggle */}
          <button
            type="button"
            onClick={() => setShowCosts((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              showCosts
                ? isDark
                  ? 'bg-slate-800 border-slate-600 text-white'
                  : 'bg-slate-100 border-slate-300 text-slate-900'
                : isDark
                  ? 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
            }`}
          >
            <Euro size={13} />
            <span>Coûts HT</span>
          </button>
        </div>
      </div>

      {/* 2. DÉCISIONS & VUE D'ENSEMBLE DES MODIFICATIONS (repliable pour garder de l'espace vertical) */}
      <div
        className={`px-4 sm:px-5 py-2.5 border-b shrink-0 ${
          isDark
            ? 'bg-slate-900/60 border-slate-800'
            : 'bg-slate-50/60 border-slate-100'
        }`}
      >
        <div className={`flex flex-wrap items-center justify-between gap-2 ${showDecisions && model.decisions.length > 0 ? 'mb-2.5' : ''}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Décisions &amp; alertes
            </span>

            {conflictCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                <AlertTriangle size={11} />
                {conflictCount} conflit{conflictCount > 1 ? 's' : ''}
              </span>
            ) : optimizationCount > 0 ? (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  isDark
                    ? 'bg-slate-800 text-slate-200'
                    : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {optimizationCount} optimisation{optimizationCount > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                <CheckCircle2 size={11} />
                Planning cohérent
              </span>
            )}

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              Tâche critique
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Tâche simple
            </span>
          </div>

          {model.decisions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDecisions((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {showDecisions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {showDecisions
                ? 'Masquer les propositions'
                : `Voir ${model.decisions.length} proposition${model.decisions.length > 1 ? 's' : ''}`}
            </button>
          )}
        </div>

        {showDecisions && model.decisions.length > 0 && (
          <div className="flex items-stretch gap-3 overflow-x-auto pb-1 custom-scrollbar">
            {model.decisions.map((dec) => {
              const isConflict = dec.kind === 'conflict'
              return (
                <div
                  key={dec.id}
                  className={`min-w-[270px] max-w-[330px] flex-shrink-0 rounded-2xl p-3 border transition-all flex flex-col justify-between gap-2.5 ${
                    isConflict
                      ? isDark
                        ? 'bg-rose-950/35 border-rose-700/70'
                        : 'bg-rose-50/70 border-rose-200'
                      : isDark
                        ? 'bg-slate-800/80 border-indigo-800/60'
                        : 'bg-white border-indigo-200/80 shadow-2xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isConflict || dec.severity === 'critical'
                              ? 'bg-rose-500'
                              : 'bg-blue-500'
                          }`}
                        />
                        <span className="text-xs font-bold truncate">
                          {dec.taskTitle}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                          isConflict || dec.severity === 'critical'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/70 dark:text-rose-200'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {dec.badgeLabel}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-300">
                      {dec.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAcceptDecision(dec)}
                      className="px-3.5 py-1 rounded-full text-[11px] font-semibold bg-[#111827] text-white hover:bg-black dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      Oui
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectDecision(dec)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isDark
                          ? 'border-slate-600 text-slate-300 hover:bg-slate-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Non
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. MAIN GANTT AREA (TABLE LEFT + TIMELINE RIGHT) */}
      {isLoadingBoard && model.items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-slate-400">
          <Loader2 size={26} className="animate-spin text-indigo-500 mb-2" />
          <p className="text-xs font-medium">
            Synchronisation des tâches Nextcloud pour le diagramme de Gantt...
          </p>
        </div>
      ) : model.items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-3">
            <Sparkles size={26} />
          </div>
          <h3 className="text-sm font-bold">
            Aucune tâche dans ce projet pour l&apos;instant
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md">
            Le diagramme de Gantt est directement lié aux tâches de l&apos;onglet
            Task Roadmap (Nextcloud). Ajoutez une tâche ou générez un planning
            type de 7 tâches pour démarrer.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#111827] text-white hover:bg-black shadow-md cursor-pointer"
            >
              <Plus size={14} />
              Nouvelle tâche
            </button>
            <button
              type="button"
              disabled={isSeedingDemo}
              onClick={() => void handleGenerateSamplePlanning()}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-indigo-700 text-indigo-300 hover:bg-indigo-950/50'
                  : 'border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70'
              }`}
            >
              {isSeedingDemo ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Sparkles size={13} />
              )}
              Générer un planning type (7 tâches Nextcloud)
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={timelineScrollRef}
          className="flex-1 min-h-[240px] min-w-0 overflow-auto custom-scrollbar relative select-none"
        >
          <div className="flex w-max min-w-full">
            {/* LEFT TABLE (sticky horizontalement + responsive par breakpoint) */}
            {showTaskTable && (
              <div
                className={`sticky left-0 z-30 flex-shrink-0 border-r shadow-[4px_0_12px_-4px_rgba(15,23,42,0.08)] ${
                  showCosts
                    ? 'w-[180px] sm:w-[250px] md:w-[340px] lg:w-[430px] xl:w-[475px]'
                    : 'w-[180px] sm:w-[250px] md:w-[330px] lg:w-[380px] xl:w-[410px]'
                } ${
                  isDark
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                {/* Table Header */}
                <div
                  style={{ height: HEADER_HEIGHT }}
                  className={`sticky top-0 z-40 grid items-center px-3 sm:px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${
                    showCosts
                      ? 'lg:grid-cols-[1.65fr_1fr_0.82fr_0.45fr_0.75fr]'
                      : 'lg:grid-cols-[1.75fr_1fr_0.85fr_0.45fr]'
                  } ${
                    isDark
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-white border-slate-200/80'
                  }`}
                >
                  <span>Axe &amp; Tâche</span>
                  <span className="hidden md:block">Responsable</span>
                  <span className="hidden sm:block">Statut</span>
                  <span className="hidden md:block text-right">%</span>
                  {showCosts && <span className="hidden lg:block text-right">Coût HT</span>}
                </div>

                {/* Table Rows (tâches + sous-tâches déroulées) */}
                <div>
                  {displayRows.map((row) => {
                    if (row.kind === 'subtask') {
                      const { parent, subtask, subIndex } = row
                      const subAssignee = subtask.assigneeId
                        ? teamMembers.find((m) => m.id === subtask.assigneeId)
                        : null
                      return (
                        <div
                          key={`subrow-${parent.id}-${subtask.id}`}
                          style={{ height: ROW_HEIGHT }}
                          onClick={() => setSelectedTaskId(parent.id)}
                          onDoubleClick={() => setEditingTask(parent.task)}
                          className={`group grid items-center px-3 sm:px-4 text-xs border-b transition-colors cursor-pointer grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${
                            showCosts
                              ? 'lg:grid-cols-[1.65fr_1fr_0.82fr_0.45fr_0.75fr]'
                              : 'lg:grid-cols-[1.75fr_1fr_0.85fr_0.45fr]'
                          } ${
                            isDark
                              ? 'border-slate-800/70 bg-slate-900/95 hover:bg-slate-800/60'
                              : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100/80'
                          }`}
                        >
                          {/* Sous-tâche indentée */}
                          <div className="flex items-center gap-1.5 min-w-0 pl-5 pr-1.5">
                            <CornerDownRight size={11} className="text-indigo-400 flex-shrink-0" />
                            <span
                              className={`truncate text-[11px] ${
                                subtask.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-700 dark:text-slate-200'
                              }`}
                              title={`${parent.code}.${subIndex + 1} ${subtask.title}`}
                            >
                              {subtask.title}
                            </span>
                          </div>

                          {/* Responsable */}
                          <div className="hidden md:flex items-center gap-1.5 min-w-0 pr-1">
                            {subAssignee ? (
                              <span className="text-[11px] truncate text-slate-500 dark:text-slate-400">
                                {subAssignee.name.split(' ')[0]}
                              </span>
                            ) : subtask.assigneeId ? (
                              <span className="text-[11px] truncate text-slate-500 dark:text-slate-400">
                                {subtask.assigneeId}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </div>

                          {/* Statut */}
                          <div className="hidden sm:block min-w-0">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                subtask.completed
                                  ? isDark
                                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isDark
                                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                                    : 'bg-white text-slate-600 border-slate-200'
                              }`}
                            >
                              {subtask.completed ? 'Terminé' : 'À faire'}
                            </span>
                          </div>

                          {/* % */}
                          <div className="hidden md:block text-right text-[11px] font-mono text-slate-500">
                            {subtask.completed ? '100%' : '0%'}
                          </div>

                          {/* Coût / Heures */}
                          {showCosts && (
                            <div className="hidden lg:block text-right text-[11px] font-mono text-slate-400">
                              {subtask.estimatedHours ? `${subtask.estimatedHours} h` : '—'}
                            </div>
                          )}
                        </div>
                      )
                    }

                    const { item } = row
                    const isSelected = selectedItem?.id === item.id
                    const dotCritical = showCriticalPath && item.isCritical
                    const subCount = item.task.subtasks?.length ?? 0
                    const isExpanded = expandedSubtaskParents.has(item.id)
                    return (
                      <div
                        key={item.id}
                        style={{ height: ROW_HEIGHT }}
                        onClick={() => setSelectedTaskId(item.id)}
                        onDoubleClick={() => setEditingTask(item.task)}
                        className={`group grid items-center px-3 sm:px-4 text-xs border-b transition-colors cursor-pointer grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${
                          showCosts
                            ? 'lg:grid-cols-[1.65fr_1fr_0.82fr_0.45fr_0.75fr]'
                            : 'lg:grid-cols-[1.75fr_1fr_0.85fr_0.45fr]'
                        } ${
                          isDark ? 'border-slate-800/80' : 'border-slate-100'
                        } ${
                          isSelected
                            ? isDark
                              ? 'bg-indigo-950/60'
                              : 'bg-indigo-50/80'
                            : isDark
                              ? 'bg-slate-900 hover:bg-slate-800/70'
                              : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        {/* Axe & Tâche */}
                        <div
                          className={`flex items-center gap-1.5 min-w-0 pr-1.5 ${
                            item.depth > 0 ? 'pl-3' : ''
                          }`}
                        >
                          {subCount > 0 ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleSubtaskExpand(item.id)
                              }}
                              title={isExpanded ? 'Replier les sous-tâches' : 'Dérouler les sous-tâches'}
                              className="p-0.5 rounded hover:bg-indigo-500/15 text-indigo-500 flex-shrink-0 cursor-pointer"
                            >
                              {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            </button>
                          ) : item.isMilestone ? (
                            <span className="w-2.5 h-2.5 rotate-45 bg-rose-600 flex-shrink-0" />
                          ) : item.depth > 0 ? (
                            <CornerDownRight
                              size={12}
                              className="text-slate-400 flex-shrink-0"
                            />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                dotCritical ? 'bg-rose-500' : 'bg-blue-500'
                              }`}
                            />
                          )}
                          <span
                            className={`truncate ${
                              item.isSummary || item.depth === 0
                                ? 'font-semibold'
                                : 'font-normal text-slate-600 dark:text-slate-300'
                            }`}
                            title={`${item.code} ${item.title}`}
                          >
                            {item.depth === 0 ? `${item.code} ${item.title}` : item.title}
                          </span>
                          {subCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-500 text-[10px] font-bold flex-shrink-0">
                              {subCount}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingTask(item.task)
                            }}
                            title="Modifier la tâche (dates, contraintes, sous-tâches, équipe)"
                            className="opacity-50 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-indigo-500 transition-opacity cursor-pointer flex-shrink-0"
                          >
                            <Pencil size={11} />
                          </button>
                        </div>

                        {/* Responsable */}
                        <div className="hidden md:flex items-center gap-1.5 min-w-0 pr-1">
                          {item.isMilestone ? (
                            <span className="text-slate-400">—</span>
                          ) : item.assignee ? (
                            <>
                              <span
                                className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${getAvatarTone(
                                  item.assignee.id
                                )}`}
                              >
                                {getInitials(item.assignee.name)}
                              </span>
                              <span className="text-[11px] truncate text-slate-600 dark:text-slate-300">
                                {item.assignee.name.split(' ')[0]}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic truncate">
                              Non assigné
                            </span>
                          )}
                        </div>

                        {/* Statut */}
                        <div className="hidden sm:block min-w-0">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border truncate max-w-full ${getStatusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>

                        {/* % */}
                        <div
                          className={`hidden md:block text-right text-[11px] font-mono ${
                            item.isSummary ? 'font-bold' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.isMilestone ? '—' : `${item.progress}%`}
                        </div>

                        {/* Coût HT */}
                        {showCosts && (
                          <div
                            className={`hidden lg:block text-right text-[11px] font-mono ${
                              item.isSummary
                                ? 'font-bold text-slate-900 dark:text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {formatCurrencyHT(item.costInternalHT)}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* RIGHT INTERACTIVE TIMELINE */}
            <div style={{ width: totalTimelineWidth }} className="relative flex-shrink-0">
              {/* Timeline Header */}
              <div
                style={{ height: HEADER_HEIGHT }}
                className={`sticky top-0 z-20 flex border-b ${
                  isDark
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                {columns.map((col) => {
                  const colWidth = Math.round(
                    (col.endDay - col.startDay) * pxPerDay
                  )
                  return (
                    <div
                      key={col.key}
                      style={{ width: colWidth }}
                      className={`flex-shrink-0 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider text-slate-400 border-r ${
                        isDark ? 'border-slate-800/80' : 'border-slate-100'
                      }`}
                    >
                      <span className="truncate px-1">{col.label}</span>
                    </div>
                  )
                })}
              </div>

              {/* Timeline Body */}
              <div
                className="relative"
                style={{ height: displayRows.length * ROW_HEIGHT }}
              >
                {/* Vertical column grid lines */}
                {columns.map((col) => {
                  const left = dayToX(col.startDay)
                  const width = Math.round((col.endDay - col.startDay) * pxPerDay)
                  return (
                    <div
                      key={`grid-${col.key}`}
                      style={{ left, width, height: '100%' }}
                      className={`pointer-events-none absolute top-0 border-r ${
                        isDark ? 'border-slate-800/60' : 'border-slate-100'
                      }`}
                    />
                  )
                })}

                {/* Horizontal row dividers */}
                {displayRows.map((row, idx) => {
                  const rowKey =
                    row.kind === 'task'
                      ? `row-bg-${row.item.id}`
                      : `row-bg-sub-${row.parent.id}-${row.subtask.id}`
                  const taskId = row.kind === 'task' ? row.item.id : row.parent.id
                  return (
                    <div
                      key={rowKey}
                      style={{ top: idx * ROW_HEIGHT, height: ROW_HEIGHT }}
                      onClick={() => setSelectedTaskId(taskId)}
                      className={`absolute left-0 right-0 border-b ${
                        isDark ? 'border-slate-800/70' : 'border-slate-100'
                      } ${
                        row.kind === 'subtask'
                          ? isDark
                            ? 'bg-slate-800/25'
                            : 'bg-slate-50/50'
                          : selectedItem?.id === taskId
                            ? isDark
                              ? 'bg-indigo-950/20'
                              : 'bg-indigo-50/30'
                            : ''
                      }`}
                    />
                  )
                })}

                {/* Today vertical red line + "Auj." pill */}
                {todayX >= 0 && todayX <= totalTimelineWidth && (
                  <div
                    style={{ left: todayX }}
                    className="pointer-events-none absolute top-0 bottom-0 z-10"
                  >
                    <div className="w-[1.5px] h-full bg-rose-500/80" />
                    <span className="absolute top-1 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold shadow-sm">
                      Auj.
                    </span>
                  </div>
                )}

                {/* SVG Dependency Connectors */}
                <svg
                  className="pointer-events-none absolute inset-0 z-10"
                  width={totalTimelineWidth}
                  height={displayRows.length * ROW_HEIGHT}
                >
                  {displayRows.map((row, rowIdx) => {
                    if (row.kind === 'subtask') {
                      const pIdx = rowIndexMap.get(row.parent.id)
                      if (pIdx === undefined) return null
                      const pX = dayToX(row.parent.startDay) + 8
                      const pY = pIdx * ROW_HEIGHT + ROW_HEIGHT / 2
                      const sX = dayToX(row.startDay)
                      const sY = rowIdx * ROW_HEIGHT + ROW_HEIGHT / 2
                      return (
                        <path
                          key={`sub-hier-${row.parent.id}-${row.subtask.id}`}
                          d={`M ${pX} ${pY + 12} L ${pX} ${sY} L ${sX - 4} ${sY}`}
                          fill="none"
                          stroke={isDark ? '#6366F1' : '#A5B4FC'}
                          strokeWidth={1.2}
                          strokeDasharray="3 2"
                        />
                      )
                    }

                    const succ = row.item
                    const succY = rowIdx * ROW_HEIGHT + ROW_HEIGHT / 2
                    const succX = dayToX(succ.startDay)

                    // Also draw soft hierarchy connector from parent to child
                    const lines: React.ReactNode[] = []
                    if (succ.parentId && rowIndexMap.has(succ.parentId)) {
                      const pIdx = rowIndexMap.get(succ.parentId)!
                      const parentItem = model.items.find((x) => x.id === succ.parentId)
                      if (parentItem) {
                        const pX = dayToX(parentItem.startDay) + 8
                        const pY = pIdx * ROW_HEIGHT + ROW_HEIGHT / 2
                        lines.push(
                          <path
                            key={`hier-${parentItem.id}-${succ.id}`}
                            d={`M ${pX} ${pY + 12} L ${pX} ${succY} L ${succX - 4} ${succY}`}
                            fill="none"
                            stroke={isDark ? '#475569' : '#CBD5E1'}
                            strokeWidth={1.2}
                          />
                        )
                      }
                    }

                    succ.dependencies.forEach((dep) => {
                      const predIdx = rowIndexMap.get(dep.predecessorId)
                      if (predIdx === undefined) return
                      const pred = model.items.find((x) => x.id === dep.predecessorId)
                      if (!pred) return
                      const predX =
                        dep.type === 'SS'
                          ? dayToX(pred.startDay)
                          : dayToX(pred.endDay)
                      const predY = predIdx * ROW_HEIGHT + ROW_HEIGHT / 2
                      const isCritEdge =
                        showCriticalPath && pred.isCritical && succ.isCritical
                      const isConflictEdge =
                        dep.type === 'FS' && succ.startDay < pred.endDay
                      const stroke = isConflictEdge
                        ? '#E11D48'
                        : isCritEdge
                          ? isDark
                            ? '#FB7185'
                            : '#94A3B8'
                          : isDark
                            ? '#475569'
                            : '#CBD5E1'

                      const midX = predX + 10
                      const targetX = succ.isMilestone ? succX - 10 : succX - 4
                      const pathD =
                        targetX >= midX
                          ? `M ${predX + 2} ${predY} L ${midX} ${predY} L ${midX} ${succY} L ${targetX} ${succY}`
                          : `M ${predX + 2} ${predY} L ${midX} ${predY} L ${midX} ${
                              predY + (succY > predY ? 16 : -16)
                            } L ${targetX - 10} ${
                              predY + (succY > predY ? 16 : -16)
                            } L ${targetX - 10} ${succY} L ${targetX} ${succY}`

                      lines.push(
                        <path
                          key={`dep-${pred.id}-${succ.id}`}
                          d={pathD}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isConflictEdge ? 2 : 1.4}
                          strokeDasharray={isConflictEdge ? '4 2' : undefined}
                        />
                      )
                    })

                    return lines
                  })}
                </svg>

                {/* Task Bars, Subtask Bars & Baseline Bars */}
                {displayRows.map((row, idx) => {
                  const rowTop = idx * ROW_HEIGHT

                  if (row.kind === 'subtask') {
                    const subLeft = dayToX(row.startDay)
                    const subWidth = Math.max(24, Math.round(row.durationDays * pxPerDay))
                    return (
                      <div
                        key={`subbar-${row.parent.id}-${row.subtask.id}`}
                        style={{
                          top: rowTop + 14,
                          left: subLeft,
                          width: subWidth,
                          height: ROW_HEIGHT - 28,
                        }}
                        onDoubleClick={() => setEditingTask(row.parent.task)}
                        title={`${row.subtask.title} (${row.durationDays} j${
                          row.subtask.estimatedHours ? ` · ${row.subtask.estimatedHours} h` : ''
                        })`}
                        className={`absolute z-20 rounded-lg flex items-center px-2 text-[10px] font-semibold shadow-2xs cursor-pointer ${
                          row.subtask.completed
                            ? 'bg-emerald-500/85 text-white'
                            : isDark
                              ? 'bg-indigo-500/75 text-white'
                              : 'bg-indigo-500/85 text-white'
                        }`}
                      >
                        <span className="truncate">{row.subtask.title}</span>
                      </div>
                    )
                  }

                  const { item } = row
                  const barLeft = dayToX(item.startDay)
                  const barWidth = Math.max(
                    26,
                    Math.round(item.durationDays * pxPerDay)
                  )
                  const isCritHighlight = showCriticalPath && item.isCritical
                  const isSelected = selectedItem?.id === item.id

                  const baseLeft = dayToX(item.baselineStartDay)
                  const baseWidth = Math.max(
                    18,
                    Math.round((item.baselineEndDay - item.baselineStartDay) * pxPerDay)
                  )

                  if (item.isMilestone) {
                    return (
                      <div
                        key={`bar-${item.id}`}
                        style={{
                          top: rowTop + ROW_HEIGHT / 2 - 11,
                          left: barLeft - 11,
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          setSelectedTaskId(item.id)
                          setDragState({
                            taskId: item.id,
                            mode: 'move',
                            originX: e.clientX,
                            initialStartDay: item.startDay,
                            initialDuration: 0,
                            deltaDays: 0,
                          })
                        }}
                        onDoubleClick={() => setEditingGanttItem(item)}
                        className="absolute z-20 flex items-center gap-2 cursor-grab active:cursor-grabbing"
                        title={`${item.code} ${item.title} (Jalon · ${item.startDate})`}
                      >
                        <span className="text-[10px] font-bold text-rose-600 -ml-6">
                          0 j
                        </span>
                        <div
                          className={`w-5 h-5 rotate-45 bg-rose-600 shadow-md transition-transform ${
                            isSelected ? 'scale-110 ring-2 ring-rose-300' : ''
                          }`}
                        />
                      </div>
                    )
                  }

                  const barColorClass =
                    item.status === 'Terminé'
                      ? 'bg-emerald-700 text-white'
                      : item.status === 'En cours'
                        ? 'bg-blue-600 text-white'
                        : isDark
                          ? 'bg-slate-700 text-slate-100'
                          : 'bg-slate-200/90 text-slate-700'

                  return (
                    <React.Fragment key={`bar-${item.id}`}>
                      {/* Ghost Baseline bar underneath */}
                      {showBaseline && (
                        <div
                          style={{
                            top: rowTop + ROW_HEIGHT - 10,
                            left: baseLeft,
                            width: baseWidth,
                          }}
                          className="pointer-events-none absolute h-1.5 rounded-full bg-slate-400/50 dark:bg-slate-500/50 z-10"
                          title={`Baseline : ${item.baselineStart} → ${item.baselineEnd}`}
                        />
                      )}

                      {/* Main Draggable Task Bar */}
                      <div
                        style={{
                          top: rowTop + 10,
                          left: barLeft,
                          width: barWidth,
                          height: ROW_HEIGHT - 20,
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          setSelectedTaskId(item.id)
                          if (item.isSummary) return
                          setDragState({
                            taskId: item.id,
                            mode: 'move',
                            originX: e.clientX,
                            initialStartDay: item.startDay,
                            initialDuration: item.durationDays,
                            deltaDays: 0,
                          })
                        }}
                        onDoubleClick={() => setEditingGanttItem(item)}
                        title={`${item.code} ${item.title} (${item.durationDays} j · ${item.startDate} → ${item.endDate}) — Glisser pour déplacer, double-clic pour éditer`}
                        className={`group/bar absolute z-20 rounded-xl flex items-center justify-center text-[11px] font-bold shadow-xs transition-shadow ${barColorClass} ${
                          item.isSummary
                            ? 'cursor-pointer'
                            : 'cursor-grab active:cursor-grabbing'
                        } ${
                          item.hasConflict
                            ? 'ring-2 ring-rose-500 ring-offset-1 dark:ring-offset-slate-900'
                            : isCritHighlight
                              ? 'ring-[1.5px] ring-rose-500/90 ring-offset-1 dark:ring-offset-slate-900'
                              : isSelected
                                ? 'ring-2 ring-indigo-400'
                                : ''
                        }`}
                      >
                        <span className="truncate px-2">
                          {item.durationDays} j
                        </span>

                        {/* Summary badge "S" matching screenshot */}
                        {item.isSummary && barWidth > 54 && (
                          <span className="absolute right-2 w-4 h-4 rounded-full bg-white text-blue-700 text-[9px] font-black flex items-center justify-center shadow-xs">
                            S
                          </span>
                        )}

                        {/* Right-edge resize handle for leaf tasks */}
                        {!item.isSummary && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation()
                              setSelectedTaskId(item.id)
                              setDragState({
                                taskId: item.id,
                                mode: 'resize',
                                originX: e.clientX,
                                initialStartDay: item.startDay,
                                initialDuration: item.durationDays,
                                deltaDays: 0,
                              })
                            }}
                            title="Étirer pour modifier la durée"
                            className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-r-xl hover:bg-black/20"
                          />
                        )}
                      </div>
                    </React.Fragment>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. BOTTOM SELECTED TASK INSPECTOR BAR */}
      {selectedItem && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-t shrink-0 ${
            isDark
              ? 'bg-slate-900/95 border-slate-800'
              : 'bg-slate-50/70 border-slate-200/80'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="pr-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tâche sélectionnée
              </p>
              <p className="text-xs font-bold truncate max-w-[240px]">
                {selectedItem.code} {selectedItem.title}{' '}
                <span
                  className={
                    selectedItem.isCritical
                      ? 'text-rose-500'
                      : 'text-slate-400 font-medium'
                  }
                >
                  (
                  {selectedItem.isCritical
                    ? 'Critique'
                    : `Marge : ${selectedItem.slackDays} j`}
                  )
                </span>
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              Mode : {selectedItem.workMode} ({selectedItem.durationDays} j ·{' '}
              {selectedItem.hours} h)
            </span>

            <span
              className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              Dépendance :{' '}
              {selectedItem.dependencies.length > 0
                ? selectedItem.dependencies
                    .map((d) => {
                      const pred = model.items.find(
                        (x) => x.id === d.predecessorId
                      )
                      return `${d.type} ${pred ? `${pred.code} ${pred.title}` : d.predecessorId} (${
                        d.lagDays >= 0 ? `+${d.lagDays}` : d.lagDays
                      } j)`
                    })
                    .join(', ')
                : 'Aucune'}
            </span>

            {showCosts && (
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-medium border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Coût interne : {formatCurrencyHT(selectedItem.costInternalHT)} ·
                Facturé : {formatCurrencyHT(selectedItem.costBilledHT)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingGanttItem(selectedItem)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Pencil size={12} />
              <span>Modifier</span>
            </button>

            <button
              type="button"
              onClick={handleSimulateDelay}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer shadow-2xs ${
                isDark
                  ? 'bg-slate-800 border-slate-600 text-white hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <FlaskConical size={13} className="text-indigo-500" />
              <span>Simuler décalage (+2 j)</span>
            </button>
          </div>
        </div>
      )}

      {/* Task Gantt Settings Modal */}
      {editingGanttItem && (
        <GanttTaskModal
          item={editingGanttItem}
          allItems={model.items}
          theme={theme}
          onClose={() => setEditingGanttItem(null)}
          onSave={handleSaveTaskModal}
          onOpenRoadmapDrawer={() => setEditingTask(editingGanttItem.task)}
        />
      )}
    </div>
  )
}
