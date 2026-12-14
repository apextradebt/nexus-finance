import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRoadmap } from '../../../context/RoadmapContext'
import {
  addDaysIso,
  applyGanttDecision,
  computeGanttModel,
  dateToDayIndex,
  dayIndexToDate,
  hydrateGanttMetaFromTasks,
  loadGanttMeta,
  saveGanttMeta,
  todayIsoDate,
  type GanttComputedTask,
  type GanttDecision,
  type GanttMetaStore,
  type GanttTaskMeta,
  type GanttZoomMode,
} from './ganttEngine'
import {
  applyDragPreviewToMeta,
  buildDisplayRows,
  buildSamplePlanningMeta,
  buildTimelineColumns,
  type GanttDisplayRow,
  type GanttDragState,
} from './ganttViewHelpers'

export function useGanttHandlers() {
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
  const [dragState, setDragState] = useState<GanttDragState | null>(null)

  const timelineScrollRef = useRef<HTMLDivElement>(null)

  // Load & hydrate Gantt metadata whenever project or Nextcloud tasks change
  useEffect(() => {
    if (!projectId) {
      setMetaStore({})
      return
    }
    const stored = loadGanttMeta(projectId)
    const { meta, changed } = hydrateGanttMetaFromTasks(activeProjectTasks, stored)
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
  const effectiveMeta = useMemo(
    () => applyDragPreviewToMeta(metaStore, dragState),
    [dragState, metaStore]
  )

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
    () => model.items.find((i) => i.id === selectedTaskId) ?? model.items[0] ?? null,
    [model.items, selectedTaskId]
  )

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
                    startDate: dayIndexToDate(current.initialStartDay + current.deltaDays),
                  }
                : {
                    ...orig,
                    durationDays: Math.max(1, current.initialDuration + current.deltaDays),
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

  const handleAcceptDecision = (decision: GanttDecision) => {
    const { nextMeta, changedTaskIds } = applyGanttDecision(decision, model.items, metaStore)
    commitMetaChange(nextMeta, changedTaskIds, true)
  }

  const handleRejectDecision = (decision: GanttDecision) => {
    if (
      decision.kind === 'conflict' &&
      decision.predecessorId &&
      decision.revertPredecessorStartDate &&
      metaStore[decision.predecessorId]
    ) {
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

  const handleSimulateDelay = () => {
    if (!selectedItem) return
    const cur = metaStore[selectedItem.id]
    if (!cur) return
    const nextStart = addDaysIso(cur.startDate, 2)
    commitMetaChange(
      { ...metaStore, [selectedItem.id]: { ...cur, startDate: nextStart } },
      [selectedItem.id],
      true
    )
  }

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

  const handleSaveTaskModal = (taskId: string, patch: Partial<GanttTaskMeta>) => {
    const cur = metaStore[taskId]
    if (!cur) return
    commitMetaChange({ ...metaStore, [taskId]: { ...cur, ...patch } }, [taskId], true)
  }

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

      const nextMeta = buildSamplePlanningMeta(metaStore, baseDay, {
        t1: t1?.id,
        t2: t2?.id,
        t3: t3?.id,
        t3a: t3a?.id,
        t3b: t3b?.id,
        t4: t4?.id,
        t5: t5?.id,
      })

      if (projectId) {
        setMetaStore(nextMeta)
        saveGanttMeta(projectId, nextMeta)
      }
    } finally {
      setIsSeedingDemo(false)
    }
  }

  const toggleSubtaskExpand = (taskId: string) => {
    setExpandedSubtaskParents((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })
  }

  const displayRows: GanttDisplayRow[] = useMemo(
    () => buildDisplayRows(model.items, expandedSubtaskParents),
    [expandedSubtaskParents, model.items]
  )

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
    el.scrollTo({ left: Math.max(0, targetX - 120), behavior: 'smooth' })
  }, [])

  // Auto-centre la timeline sur la première tâche à l'ouverture / changement de zoom
  useEffect(() => {
    const el = timelineScrollRef.current
    if (!el || model.items.length === 0) return
    const firstStartDay = model.items.reduce(
      (min, item) => Math.min(min, item.startDay),
      model.items[0].startDay,
    )
    el.scrollLeft = Math.max(0, dayToX(firstStartDay) - 80)
  }, [projectId, zoomMode, model.items.length, dayToX])

  const conflictCount = model.decisions.filter((d) => d.kind === 'conflict').length
  const optimizationCount = model.decisions.filter((d) => d.kind === 'optimization').length

  return {
    teamMembers,
    isLoadingBoard,
    setEditingTask,
    setIsNewTaskModalOpen,
    model,
    selectedItem,
    displayRows,
    rowIndexMap,
    columns,
    pxPerDay,
    totalTimelineWidth,
    todayX,
    dayToX,
    timelineScrollRef,
    scrollTimelineToX,
    zoomMode,
    setZoomMode,
    showCriticalPath,
    setShowCriticalPath,
    showBaseline,
    setShowBaseline,
    showCosts,
    setShowCosts,
    showTaskTable,
    setShowTaskTable,
    showDecisions,
    setShowDecisions,
    expandedSubtaskParents,
    toggleSubtaskExpand,
    setSelectedTaskId,
    editingGanttItem,
    setEditingGanttItem,
    isSeedingDemo,
    setDragState,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    conflictCount,
    optimizationCount,
    handleUndo,
    handleRedo,
    handleAcceptDecision,
    handleRejectDecision,
    handleSimulateDelay,
    handleSnapshotBaseline,
    handleSaveTaskModal,
    handleGenerateSamplePlanning,
  }
}
