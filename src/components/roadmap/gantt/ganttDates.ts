import type { GanttMetaStore } from './ganttTypes'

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
