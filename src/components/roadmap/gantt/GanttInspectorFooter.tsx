import React from 'react'
import { FlaskConical, Pencil } from 'lucide-react'
import { formatCurrencyHT, type GanttComputedTask } from './ganttEngine'

interface GanttInspectorFooterProps {
  isDark: boolean
  selectedItem: GanttComputedTask
  allItems: GanttComputedTask[]
  showCosts: boolean
  onEditGanttItem: (item: GanttComputedTask) => void
  onSimulateDelay: () => void
}

export const GanttInspectorFooter: React.FC<GanttInspectorFooterProps> = ({
  isDark,
  selectedItem,
  allItems,
  showCosts,
  onEditGanttItem,
  onSimulateDelay,
}) => {
  const pillClass = `px-3 py-1 rounded-full text-[11px] font-medium border ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-slate-300'
      : 'bg-white border-slate-200 text-slate-600'
  }`

  return (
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

        <span className={pillClass}>
          Mode : {selectedItem.workMode} ({selectedItem.durationDays} j ·{' '}
          {selectedItem.hours} h)
        </span>

        <span className={pillClass}>
          Dépendance :{' '}
          {selectedItem.dependencies.length > 0
            ? selectedItem.dependencies
                .map((d) => {
                  const pred = allItems.find((x) => x.id === d.predecessorId)
                  return `${d.type} ${
                    pred ? `${pred.code} ${pred.title}` : d.predecessorId
                  } (${d.lagDays >= 0 ? `+${d.lagDays}` : d.lagDays} j)`
                })
                .join(', ')
            : 'Aucune'}
        </span>

        {showCosts && (
          <span className={pillClass}>
            Coût interne : {formatCurrencyHT(selectedItem.costInternalHT)} ·
            Facturé : {formatCurrencyHT(selectedItem.costBilledHT)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onEditGanttItem(selectedItem)}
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
          onClick={onSimulateDelay}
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
  )
}
