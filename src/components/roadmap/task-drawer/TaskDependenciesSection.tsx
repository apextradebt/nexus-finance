import React, { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, GitBranch, Plus, X } from 'lucide-react'
import type { Task, TaskDependency, TaskDependencyType } from '../../../types/roadmap'
import { addDaysToIso, formatShortFr } from './dateHelpers'

const DEP_TYPE_LABELS: Record<TaskDependencyType, string> = {
  FS: 'Fin → Début (finir avant de commencer)',
  SS: 'Début → Début (commencer ensemble)',
  FF: 'Fin → Fin (terminer ensemble)',
}

interface TaskDependenciesSectionProps {
  taskId: string
  startDate: string
  allProjectTasks: Task[]
  dependencies: TaskDependency[]
  onAdd: (predecessorId: string, type: TaskDependencyType, lagDays: number) => void
  onRemove: (predecessorId: string) => void
  onAlignStartDate: (earliestAllowedStart: string) => void
  isDark: boolean
  inputCls: string
}

export const TaskDependenciesSection: React.FC<TaskDependenciesSectionProps> = ({
  taskId,
  startDate,
  allProjectTasks,
  dependencies,
  onAdd,
  onRemove,
  onAlignStartDate,
  isDark,
  inputCls,
}) => {
  const [newPredId, setNewPredId] = useState('')
  const [newDepType, setNewDepType] = useState<TaskDependencyType>('FS')

  const { tasksBeforeStart, otherCandidateTasks } = useMemo(() => {
    const linked = new Set(dependencies.map((d) => d.predecessorId))
    const others = allProjectTasks.filter((t) => t.id !== taskId && !linked.has(t.id))
    const before: Task[] = []
    const rest: Task[] = []
    for (const t of others) {
      const tEnd = t.endDate || (t.dueDateIso ? t.dueDateIso.slice(0, 10) : '')
      if (startDate && tEnd && tEnd <= startDate) before.push(t)
      else rest.push(t)
    }
    return { tasksBeforeStart: before, otherCandidateTasks: rest }
  }, [allProjectTasks, dependencies, startDate, taskId])

  const earliestAllowedStart = useMemo(() => {
    let latest: string | null = null
    for (const dep of dependencies) {
      if (dep.type !== 'FS') continue
      const pred = allProjectTasks.find((t) => t.id === dep.predecessorId)
      const predEnd = pred?.endDate || (pred?.dueDateIso ? pred.dueDateIso.slice(0, 10) : '')
      if (!predEnd) continue
      const requiredStart = addDaysToIso(predEnd, (dep.lagDays ?? 0) + 1)
      if (!latest || requiredStart > latest) latest = requiredStart
    }
    return latest
  }, [allProjectTasks, dependencies])

  const hasConflict = Boolean(
    earliestAllowedStart && startDate && startDate < earliestAllowedStart,
  )

  const handleManualAdd = () => {
    if (!newPredId) return
    onAdd(newPredId, newDepType, 0)
    setNewPredId('')
  }

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/70'
      }`}
    >
      <span className="flex items-center gap-1.5 text-xs font-bold">
        <GitBranch size={14} className="text-indigo-500" />
        Contraintes &amp; tâches prérequises ({dependencies.length})
      </span>

      {dependencies.length > 0 && (
        <div className="space-y-1.5">
          {dependencies.map((dep) => {
            const pred = allProjectTasks.find((t) => t.id === dep.predecessorId)
            const predEnd =
              pred?.endDate || (pred?.dueDateIso ? pred.dueDateIso.slice(0, 10) : '')
            return (
              <div
                key={dep.predecessorId}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isDark ? 'border-slate-700 bg-slate-900/70' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="min-w-0">
                  <span className="font-semibold">
                    {pred ? pred.title : `Tâche #${dep.predecessorId}`}
                  </span>
                  <span className="ml-2 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-500">
                    {dep.type}
                  </span>
                  {predEnd && (
                    <span className="ml-2 text-[11px] text-slate-400">
                      Fin : {formatShortFr(predEnd)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(dep.predecessorId)}
                  className="text-rose-500 hover:bg-rose-500/10 rounded-lg p-1 cursor-pointer"
                  title="Retirer cette contrainte"
                >
                  <X size={13} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {hasConflict && earliestAllowedStart && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
          <span className="flex items-center gap-1.5 font-medium">
            <AlertTriangle size={14} className="shrink-0" />
            Début trop tôt : début recommandé le{' '}
            <strong>{formatShortFr(earliestAllowedStart)}</strong>
          </span>
          <button
            type="button"
            onClick={() => onAlignStartDate(earliestAllowedStart)}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
          >
            Ajuster la date
            <ArrowRight size={11} />
          </button>
        </div>
      )}

      {tasksBeforeStart.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
            Tâches antérieures disponibles (finissent avant le {formatShortFr(startDate)}) :
          </p>
          <div className="flex flex-wrap gap-1.5">
            {tasksBeforeStart.map((cand) => {
              const candEnd =
                cand.endDate || (cand.dueDateIso ? cand.dueDateIso.slice(0, 10) : '')
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => onAdd(cand.id, 'FS', 0)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    isDark
                      ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Plus size={11} />
                  <span>{cand.title}</span>
                  {candEnd && (
                    <span className="opacity-70 text-[10px]">({formatShortFr(candEnd)})</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {(tasksBeforeStart.length > 0 || otherCandidateTasks.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_auto] gap-2 pt-1">
          <select
            value={newPredId}
            onChange={(e) => setNewPredId(e.target.value)}
            className={inputCls}
          >
            <option value="">Choisir une tâche prérequise...</option>
            {tasksBeforeStart.length > 0 && (
              <optgroup label="Terminées avant le début">
                {tasksBeforeStart.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
            )}
            {otherCandidateTasks.length > 0 && (
              <optgroup label="Autres tâches du projet">
                {otherCandidateTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <select
            value={newDepType}
            onChange={(e) => setNewDepType(e.target.value as TaskDependencyType)}
            className={inputCls}
          >
            {(['FS', 'SS', 'FF'] as TaskDependencyType[]).map((dt) => (
              <option key={dt} value={dt}>
                {DEP_TYPE_LABELS[dt]}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!newPredId}
            onClick={handleManualAdd}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
          >
            <Plus size={13} />
            Lier
          </button>
        </div>
      )}
    </div>
  )
}
