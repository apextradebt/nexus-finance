import { GanttChart } from 'lucide-react'
import { getCardClass, getSubtleText } from './StyleClass'
import {
  addDays,
  DAY_MS,
  formatShortFr,
  type GanttHorizon,
  type GanttWindow,
  type HomeTaskItem,
  type TaskScope,
} from './useHomeProjects'

interface HomePseudoGanttProps {
  tasks: HomeTaskItem[]
  scope: TaskScope
  isDark: boolean
  today: Date
  horizonDays: GanttHorizon
  onHorizonChange: (days: GanttHorizon) => void
  ganttWindow: GanttWindow
  hoveredTaskId: string | null
  onHoverTask: (taskId: string | null) => void
  onOpenProject: (projectId: string, tab: 'roadmap' | 'gantt') => void
}

const HORIZON_OPTIONS: readonly GanttHorizon[] = [14, 30, 90]

export function HomePseudoGantt({
  tasks,
  scope,
  isDark,
  today,
  horizonDays,
  onHorizonChange,
  ganttWindow,
  hoveredTaskId,
  onHoverTask,
  onOpenProject,
}: HomePseudoGanttProps) {
  return (
    <div className={`${getCardClass(isDark)} xl:col-span-7 flex flex-col`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GanttChart size={17} className="text-indigo-500" />
          <div>
            <h3 className="text-sm font-bold">
              {scope === 'mine' ? 'Pseudo-Gantt de mes tâches' : 'Pseudo-Gantt des tâches'}
            </h3>
            <p className={`text-[11px] ${getSubtleText(isDark)}`}>
              Projection chronologique • Cliquez sur une barre pour ouvrir le Gantt du projet
            </p>
          </div>
        </div>

        {/* Sélecteur d'horizon */}
        <div
          className={`inline-flex items-center rounded-xl border p-0.5 text-[11px] font-medium ${
            isDark ? 'border-slate-700 bg-slate-800/80' : 'border-slate-200 bg-slate-100'
          }`}
        >
          {HORIZON_OPTIONS.map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => onHorizonChange(days)}
              className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                horizonDays === days
                  ? isDark
                    ? 'bg-slate-900 text-indigo-300 font-semibold shadow-xs'
                    : 'bg-white text-indigo-600 font-semibold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              {days}j
            </button>
          ))}
        </div>
      </div>

      {/* En-tête de la frise chronologique */}
      <div className="mb-2 flex items-center gap-3 px-1">
        <div className="w-36 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Tâche
        </div>
        <div className="relative flex-1 h-5">
          {ganttWindow.ticks.map((tick, i) => (
            <span
              key={`${tick.label}-${i}`}
              style={{ left: `${tick.leftPct}%` }}
              className="absolute top-0 -translate-x-1/2 text-[10px] font-medium text-slate-400 whitespace-nowrap"
            >
              {tick.label}
            </span>
          ))}
        </div>
      </div>

      {/* Pistes du pseudo-Gantt */}
      <div className="relative max-h-[430px] overflow-y-auto pr-1 custom-scrollbar space-y-2">
        {tasks.map((task, idx) => {
          const isHovered = hoveredTaskId === task.id
          const effStart = task.startDate ?? today
          const effEnd =
            task.endDate ??
            addDays(
              effStart,
              task.estimatedHours ? Math.max(1, Math.ceil(task.estimatedHours / 7)) : 2,
            )

          const durationDays = Math.max(
            1,
            Math.round((effEnd.getTime() - effStart.getTime()) / DAY_MS) + 1,
          )

          const rawLeftPct =
            ((effStart.getTime() - ganttWindow.windowStart.getTime()) / ganttWindow.totalSpanMs) *
            100
          const rawRightPct =
            ((addDays(effEnd, 1).getTime() - ganttWindow.windowStart.getTime()) /
              ganttWindow.totalSpanMs) *
            100

          const isBeforeWindow = rawRightPct <= 0
          const isAfterWindow = rawLeftPct >= 100
          const clampedLeft = Math.max(0, Math.min(96, rawLeftPct))
          const clampedRight = Math.max(clampedLeft + 4, Math.min(100, rawRightPct))
          const barWidthPct = Math.max(4, clampedRight - clampedLeft)

          const barColor = task.isDone
            ? '#10b981'
            : task.isOverdue
              ? '#f43f5e'
              : task.projectColor

          return (
            <div
              key={task.id}
              onMouseEnter={() => onHoverTask(task.id)}
              onMouseLeave={() => onHoverTask(null)}
              onClick={() => onOpenProject(task.projectId, 'gantt')}
              className={`flex items-center gap-3 rounded-xl px-2 py-2 transition cursor-pointer ${
                isHovered
                  ? isDark
                    ? 'bg-indigo-950/35'
                    : 'bg-indigo-50/70'
                  : isDark
                    ? 'hover:bg-slate-800/50'
                    : 'hover:bg-slate-50'
              }`}
            >
              {/* Libellé gauche */}
              <div className="w-36 shrink-0 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: task.projectColor }}
                  />
                  <span className="truncate text-xs font-medium">{task.title}</span>
                </div>
                <p className={`truncate text-[10px] pl-5 ${getSubtleText(isDark)}`}>
                  {task.projectName}
                </p>
              </div>

              {/* Rail de frise */}
              <div
                className={`relative h-8 flex-1 rounded-xl overflow-hidden border ${
                  isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-100 bg-slate-50/90'
                }`}
              >
                {ganttWindow.ticks.map((tick, i) => (
                  <div
                    key={i}
                    style={{ left: `${tick.leftPct}%` }}
                    className={`absolute top-0 bottom-0 w-px ${
                      isDark ? 'bg-slate-800/80' : 'bg-slate-200/70'
                    }`}
                  />
                ))}

                <div
                  style={{ left: `${ganttWindow.todayPct}%` }}
                  title="Aujourd'hui"
                  className="absolute top-0 bottom-0 z-10 w-0.5 bg-rose-500/80"
                />

                {isBeforeWindow || isAfterWindow ? (
                  <div
                    className={`absolute inset-y-1 flex items-center px-2.5 text-[10px] font-medium ${
                      isBeforeWindow ? 'left-1' : 'right-1'
                    } ${getSubtleText(isDark)}`}
                  >
                    {isBeforeWindow
                      ? `← ${formatShortFr(effEnd)}`
                      : `${formatShortFr(effStart)} →`}
                  </div>
                ) : (
                  <div
                    title={`${task.title} (${task.projectName}) • ${
                      task.hasExplicitDates
                        ? `${formatShortFr(effStart)} → ${formatShortFr(effEnd)} (${durationDays}j)`
                        : 'Dates non définies (estimation visuelle)'
                    }`}
                    style={{
                      left: `${clampedLeft}%`,
                      width: `${barWidthPct}%`,
                      backgroundColor: task.hasExplicitDates ? barColor : 'transparent',
                      borderColor: barColor,
                    }}
                    className={`absolute top-1.5 bottom-1.5 z-20 flex items-center justify-between rounded-lg px-2 text-[10px] font-semibold transition-all ${
                      task.hasExplicitDates
                        ? 'text-white shadow-xs'
                        : isDark
                          ? 'border border-dashed text-slate-200 bg-slate-800/80'
                          : 'border border-dashed text-slate-700 bg-white/90'
                    }`}
                  >
                    <span className="truncate">
                      {task.hasExplicitDates ? `${durationDays}j` : 'À planifier'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Légende */}
      <div
        className={`mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-[11px] ${
          isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
        }`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            En retard
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            Planifiée (couleur projet)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-indigo-400" />
            À planifier
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-rose-500" />
            Aujourd’hui
          </span>
        </div>
        <span>Horizon : {horizonDays} jours</span>
      </div>
    </div>
  )
}
