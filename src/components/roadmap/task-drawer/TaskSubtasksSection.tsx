import React, { useState } from 'react'
import { ListChecks, Plus, Trash2 } from 'lucide-react'
import type { SubTask } from '../../../types/roadmap'
import type { CompanyMember } from '../../../types/user'
import { formatShortFr } from './dateHelpers'

interface TaskSubtasksSectionProps {
  subtasks: SubTask[]
  defaultStartDate: string
  defaultEndDate: string
  defaultAssigneeId?: string
  selectableMembers: CompanyMember[]
  onAdd: (subtask: SubTask) => void
  onToggle: (subId: string) => void
  onDelete: (subId: string) => void
  isDark: boolean
  inputCls: string
}

export const TaskSubtasksSection: React.FC<TaskSubtasksSectionProps> = ({
  subtasks,
  defaultStartDate,
  defaultEndDate,
  defaultAssigneeId,
  selectableMembers,
  onAdd,
  onToggle,
  onDelete,
  isDark,
  inputCls,
}) => {
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [hours, setHours] = useState('')
  const [assigneeId, setAssigneeId] = useState('')

  const completedCount = subtasks.filter((s) => s.completed).length

  const handleAdd = () => {
    if (!title.trim()) return
    onAdd({
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      startDate: startDate || defaultStartDate || undefined,
      endDate: endDate || defaultEndDate || undefined,
      estimatedHours: hours.trim() ? Number(hours.replace(',', '.')) || undefined : undefined,
      completed: false,
      assigneeId: assigneeId || defaultAssigneeId || undefined,
    })
    setTitle('')
    setStartDate('')
    setEndDate('')
    setHours('')
    setAssigneeId('')
  }

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/70'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold">
          <ListChecks size={14} className="text-indigo-500" />
          Sous-tâches ({completedCount}/{subtasks.length})
        </span>
        {subtasks.length > 0 && (
          <span className="text-[11px] font-semibold text-emerald-500">
            {Math.round((completedCount / subtasks.length) * 100)}% complété
          </span>
        )}
      </div>

      {subtasks.length > 0 && (
        <div className="space-y-1.5">
          {subtasks.map((sub) => (
            <div
              key={sub.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                isDark ? 'border-slate-700 bg-slate-900/70' : 'border-slate-200 bg-white'
              }`}
            >
              <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sub.completed}
                  onChange={() => onToggle(sub.id)}
                  className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                />
                <span
                  className={`truncate font-medium ${
                    sub.completed ? 'line-through text-slate-400' : ''
                  }`}
                >
                  {sub.title}
                </span>
              </label>

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                {(sub.startDate || sub.endDate) && (
                  <span>
                    {sub.startDate ? formatShortFr(sub.startDate) : '?'} →{' '}
                    {sub.endDate ? formatShortFr(sub.endDate) : '?'}
                  </span>
                )}
                {sub.estimatedHours !== undefined && (
                  <span className="font-mono">{sub.estimatedHours}h</span>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(sub.id)}
                  className="text-rose-500 hover:bg-rose-500/10 rounded-lg p-1 cursor-pointer"
                  title="Supprimer la sous-tâche"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 pt-1">
        <div className="flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAdd()
              }
            }}
            placeholder="Ajouter une sous-tâche (ex: Intégration API, Tests unitaires...)"
            className={inputCls}
          />
          <button
            type="button"
            disabled={!title.trim()}
            onClick={handleAdd}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
          >
            <Plus size={13} />
            Ajouter
          </button>
        </div>

        {title.trim() && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Début sous-tâche"
              className={inputCls}
            />
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              title="Fin sous-tâche"
              className={inputCls}
            />
            <input
              type="number"
              min={0}
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="Heures"
              className={inputCls}
            />
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className={inputCls}
            >
              <option value="">Responsable...</option>
              {selectableMembers.map((m, idx) => (
                <option key={`${m.id}-${idx}`} value={m.identifiant}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  )
}
