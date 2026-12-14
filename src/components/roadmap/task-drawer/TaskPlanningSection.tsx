import React from 'react'
import { Calendar, Clock, AlertTriangle } from 'lucide-react'

interface TaskPlanningSectionProps {
  startDate: string
  endDate: string
  estimatedHours: string
  durationDays: number | null
  hasDateOrderError: boolean
  onStartDateChange: (val: string) => void
  onEndDateChange: (val: string) => void
  onEstimatedHoursChange: (val: string) => void
  isDark: boolean
  inputCls: string
}

export const TaskPlanningSection: React.FC<TaskPlanningSectionProps> = ({
  startDate,
  endDate,
  estimatedHours,
  durationDays,
  hasDateOrderError,
  onStartDateChange,
  onEndDateChange,
  onEstimatedHoursChange,
  isDark,
  inputCls,
}) => (
  <div
    className={`rounded-2xl border p-4 space-y-3 ${
      isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/70'
    }`}
  >
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-1.5 text-xs font-bold">
        <Calendar size={14} className="text-indigo-500" />
        Planification (Début &amp; Fin)
      </span>
      {durationDays !== null && durationDays > 0 && (
        <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
          Durée : {durationDays} jour{durationDays > 1 ? 's' : ''}
        </span>
      )}
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Date de début
        </label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Date de fin
        </label>
        <input
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(e) => onEndDateChange(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mb-1">
          <Clock size={11} />
          Charge estimée (h)
        </label>
        <input
          type="number"
          min={0}
          step="0.5"
          value={estimatedHours}
          onChange={(e) => onEstimatedHoursChange(e.target.value)}
          placeholder="Ex: 14"
          className={inputCls}
        />
      </div>
    </div>

    {hasDateOrderError && (
      <p className="text-xs font-medium text-rose-500 flex items-center gap-1.5">
        <AlertTriangle size={13} />
        La date de fin doit être postérieure ou égale à la date de début.
      </p>
    )}
  </div>
)
