import React from 'react'
import {
  Undo2,
  Redo2,
  ChevronDown,
  Route,
  Layers,
  Euro,
  PanelLeftClose,
  PanelLeftOpen,
  CalendarClock,
} from 'lucide-react'
import type { GanttZoomMode } from './ganttEngine'

interface GanttToolbarProps {
  isDark: boolean
  showTaskTable: boolean
  onToggleTaskTable: () => void
  onSnapshotBaseline: () => void
  onScrollToToday: () => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  zoomMode: GanttZoomMode
  onZoomChange: (zoom: GanttZoomMode) => void
  showCriticalPath: boolean
  onToggleCriticalPath: () => void
  showBaseline: boolean
  onToggleBaseline: () => void
  showCosts: boolean
  onToggleCosts: () => void
}

export const GanttToolbar: React.FC<GanttToolbarProps> = ({
  isDark,
  showTaskTable,
  onToggleTaskTable,
  onSnapshotBaseline,
  onScrollToToday,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoomMode,
  onZoomChange,
  showCriticalPath,
  onToggleCriticalPath,
  showBaseline,
  onToggleBaseline,
  showCosts,
  onToggleCosts,
}) => (
  <div
    className={`flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b shrink-0 ${
      isDark ? 'border-slate-800' : 'border-slate-100'
    }`}
  >
    <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
      <button
        type="button"
        onClick={onToggleTaskTable}
        title={showTaskTable ? 'Masquer la liste des tâches' : 'Afficher la liste des tâches'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
          isDark
            ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800'
            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
        }`}
      >
        {showTaskTable ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
        <span className="hidden sm:inline">
          {showTaskTable ? 'Masquer liste' : 'Afficher liste'}
        </span>
      </button>

      <h2 className="text-sm sm:text-base font-bold tracking-tight">
        Diagramme de Gantt
      </h2>
      <button
        type="button"
        onClick={onSnapshotBaseline}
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
      <button
        type="button"
        onClick={onScrollToToday}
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
          isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Annuler (Undo)"
          className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <Undo2 size={13} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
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
          onChange={(e) => onZoomChange(e.target.value as GanttZoomMode)}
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
        onClick={onToggleCriticalPath}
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
        onClick={onToggleBaseline}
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
        onClick={onToggleCosts}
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
)
