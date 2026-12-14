import React from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react'
import type { GanttDecision } from './ganttEngine'

interface GanttDecisionsBarProps {
  isDark: boolean
  decisions: GanttDecision[]
  conflictCount: number
  optimizationCount: number
  showDecisions: boolean
  onToggleShowDecisions: () => void
  onAcceptDecision: (decision: GanttDecision) => void
  onRejectDecision: (decision: GanttDecision) => void
}

export const GanttDecisionsBar: React.FC<GanttDecisionsBarProps> = ({
  isDark,
  decisions,
  conflictCount,
  optimizationCount,
  showDecisions,
  onToggleShowDecisions,
  onAcceptDecision,
  onRejectDecision,
}) => (
  <div
    className={`px-4 sm:px-5 py-2.5 border-b shrink-0 ${
      isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50/60 border-slate-100'
    }`}
  >
    <div
      className={`flex flex-wrap items-center justify-between gap-2 ${
        showDecisions && decisions.length > 0 ? 'mb-2.5' : ''
      }`}
    >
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
              isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-200/80 text-slate-700'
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

      {decisions.length > 0 && (
        <button
          type="button"
          onClick={onToggleShowDecisions}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
            isDark
              ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {showDecisions ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {showDecisions
            ? 'Masquer les propositions'
            : `Voir ${decisions.length} proposition${decisions.length > 1 ? 's' : ''}`}
        </button>
      )}
    </div>

    {showDecisions && decisions.length > 0 && (
      <div className="flex items-stretch gap-3 overflow-x-auto pb-1 custom-scrollbar">
        {decisions.map((dec) => {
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
                    <span className="text-xs font-bold truncate">{dec.taskTitle}</span>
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
                  onClick={() => onAcceptDecision(dec)}
                  className="px-3.5 py-1 rounded-full text-[11px] font-semibold bg-[#111827] text-white hover:bg-black dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Oui
                </button>
                <button
                  type="button"
                  onClick={() => onRejectDecision(dec)}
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
)
