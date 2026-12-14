import {
  dateToDayIndex,
  dayIndexToDate,
  getIsoWeekNumber,
  type GanttComputedTask,
  type GanttMetaStore,
  type GanttZoomMode,
} from './ganttEngine'

export const ROW_HEIGHT = 48
export const HEADER_HEIGHT = 40

export interface TimelineColumn {
  key: string
  label: string
  startDay: number
  endDay: number // exclusive
}

export interface GanttDragState {
  taskId: string
  mode: 'move' | 'resize'
  originX: number
  initialStartDay: number
  initialDuration: number
  deltaDays: number
}

export type GanttDisplayRow =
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

const AVATAR_TONES = [
  'bg-blue-600 text-white',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
]

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export function getAvatarTone(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_TONES[h % AVATAR_TONES.length]
}

export function getStatusBadgeClass(
  status: GanttComputedTask['status'],
  isDark: boolean
): string {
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

export function buildTimelineColumns(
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
    const startDt = new Date(startDay * 86_400_000)
    const dow = startDt.getUTCDay() || 7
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

export function buildSamplePlanningMeta(
  existingMeta: GanttMetaStore,
  baseDay: number,
  ids: {
    t1?: string
    t2?: string
    t3?: string
    t3a?: string
    t3b?: string
    t4?: string
    t5?: string
  }
): GanttMetaStore {
  const d = (offset: number) => dayIndexToDate(baseDay + offset)
  const nextMeta: GanttMetaStore = { ...existingMeta }

  if (ids.t1) {
    nextMeta[ids.t1] = {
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
  if (ids.t2) {
    nextMeta[ids.t2] = {
      code: '1.2',
      startDate: d(4),
      durationDays: 4,
      parentId: null,
      dependencies: ids.t1 ? [{ predecessorId: ids.t1, type: 'FS', lagDays: 0 }] : [],
      progress: 100,
      costInternalHT: 1760,
      costBilledHT: 2720,
      workMode: 'Travail fixe',
      baselineStart: d(4),
      baselineEnd: d(8),
    }
  }
  if (ids.t3) {
    nextMeta[ids.t3] = {
      code: '1.3',
      startDate: d(8),
      durationDays: 7,
      parentId: null,
      dependencies: ids.t2 ? [{ predecessorId: ids.t2, type: 'FS', lagDays: 0 }] : [],
      progress: 62,
      costInternalHT: 4620,
      costBilledHT: 7160,
      workMode: 'Travail fixe',
      baselineStart: d(8),
      baselineEnd: d(15),
    }
  }
  if (ids.t3a && ids.t3) {
    nextMeta[ids.t3a] = {
      code: '1.3.1',
      startDate: d(9),
      durationDays: 4,
      parentId: ids.t3,
      dependencies: [],
      progress: 80,
      costInternalHT: 2100,
      costBilledHT: 3250,
      workMode: 'Travail fixe',
      baselineStart: d(9),
      baselineEnd: d(13),
    }
  }
  if (ids.t3b && ids.t3) {
    nextMeta[ids.t3b] = {
      code: '1.3.2',
      startDate: d(10),
      durationDays: 5,
      parentId: ids.t3,
      dependencies: [],
      progress: 55,
      costInternalHT: 2520,
      costBilledHT: 3910,
      workMode: 'Travail fixe',
      baselineStart: d(10),
      baselineEnd: d(15),
    }
  }
  if (ids.t4 && ids.t3) {
    nextMeta[ids.t4] = {
      code: '1.4',
      startDate: d(15),
      durationDays: 3,
      parentId: null,
      dependencies: [{ predecessorId: ids.t3, type: 'FS', lagDays: 0 }],
      progress: 0,
      costInternalHT: 710,
      costBilledHT: 1100,
      workMode: 'Travail fixe',
      baselineStart: d(15),
      baselineEnd: d(18),
    }
  }
  if (ids.t5 && ids.t4) {
    nextMeta[ids.t5] = {
      code: '1.5',
      startDate: d(18),
      durationDays: 0,
      isMilestone: true,
      parentId: null,
      dependencies: [{ predecessorId: ids.t4, type: 'FS', lagDays: 0 }],
      progress: 0,
      costInternalHT: 0,
      costBilledHT: 0,
      workMode: 'Travail fixe',
      baselineStart: d(18),
      baselineEnd: d(18),
    }
  }

  return nextMeta
}

export function buildDisplayRows(
  items: GanttComputedTask[],
  expandedSubtaskParents: Set<string>
): GanttDisplayRow[] {
  const rows: GanttDisplayRow[] = []
  for (const item of items) {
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
}

export function applyDragPreviewToMeta(
  metaStore: GanttMetaStore,
  dragState: GanttDragState | null
): GanttMetaStore {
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
}
