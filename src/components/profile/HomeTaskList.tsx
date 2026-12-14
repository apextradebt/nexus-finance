import { Calendar, Clock, ListChecks } from 'lucide-react'
import { getCardClass, getSubtleText } from './StyleClass'
import {
  formatShortFr,
  getStatusBadgeClass,
  normalizeHexColor,
  type HomeTaskItem,
  type TaskScope,
} from './useHomeProjects'

interface HomeTaskListProps {
  tasks: HomeTaskItem[]
  scope: TaskScope
  isDark: boolean
  hoveredTaskId: string | null
  onHoverTask: (taskId: string | null) => void
  onOpenProject: (projectId: string, tab: 'roadmap' | 'gantt') => void
}

export function HomeTaskList({
  tasks,
  scope,
  isDark,
  hoveredTaskId,
  onHoverTask,
  onOpenProject,
}: HomeTaskListProps) {
  return (
    <div className={`${getCardClass(isDark)} xl:col-span-5 flex flex-col`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListChecks size={17} className="text-indigo-500" />
          <div>
            <h3 className="text-sm font-bold">
              {scope === 'mine' ? 'Mes tâches dans l’ordre' : 'Tâches projet dans l’ordre'}
            </h3>
            <p className={`text-[11px] ${getSubtleText(isDark)}`}>
              Priorisées par urgence, échéance et avancement
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {tasks.length}
        </span>
      </div>

      <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1 custom-scrollbar">
        {tasks.map((task, idx) => {
          const isHovered = hoveredTaskId === task.id
          return (
            <button
              key={task.id}
              type="button"
              onMouseEnter={() => onHoverTask(task.id)}
              onMouseLeave={() => onHoverTask(null)}
              onClick={() => onOpenProject(task.projectId, 'roadmap')}
              className={`group w-full rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                isHovered
                  ? isDark
                    ? 'border-indigo-400/60 bg-indigo-950/35'
                    : 'border-indigo-300 bg-indigo-50/60 shadow-xs'
                  : isDark
                    ? 'border-slate-800 bg-slate-800/45 hover:border-slate-700'
                    : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-white'
              } ${task.isDone ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    task.isOverdue
                      ? 'bg-rose-500 text-white'
                      : task.isDone
                        ? 'bg-emerald-500 text-white'
                        : isDark
                          ? 'bg-slate-700 text-slate-200'
                          : 'bg-slate-900 text-white'
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium truncate">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: task.projectColor }}
                      />
                      <span className={getSubtleText(isDark)}>{task.projectName}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(
                        task.statusKey,
                        isDark,
                      )}`}
                    >
                      {task.statusLabel}
                    </span>
                  </div>

                  <p
                    className={`mt-1 text-xs font-semibold leading-snug ${
                      task.isDone ? 'line-through' : ''
                    }`}
                  >
                    {task.title}
                  </p>

                  <div
                    className={`mt-2 flex flex-wrap items-center gap-3 text-[11px] ${getSubtleText(
                      isDark,
                    )}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} />
                      {task.hasExplicitDates && task.startDate && task.endDate
                        ? task.startDate.getTime() === task.endDate.getTime()
                          ? formatShortFr(task.endDate)
                          : `${formatShortFr(task.startDate)} → ${formatShortFr(task.endDate)}`
                        : 'Non planifiée'}
                    </span>
                    {task.estimatedHours ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {task.estimatedHours} h
                      </span>
                    ) : null}
                    {task.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag.id}
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: `${normalizeHexColor(tag.color)}22`,
                          color: isDark ? '#e2e8f0' : '#334155',
                        }}
                      >
                        {tag.title}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
