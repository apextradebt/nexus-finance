import React from 'react'
import { ChevronDown, ChevronRight, CornerDownRight, Pencil } from 'lucide-react'
import type { Task, TeamMember } from '../../../types/roadmap'
import { formatCurrencyHT, type GanttComputedTask } from './ganttEngine'
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  getAvatarTone,
  getInitials,
  getStatusBadgeClass,
  type GanttDisplayRow,
} from './ganttViewHelpers'

interface GanttSidebarProps {
  isDark: boolean
  showCosts: boolean
  showCriticalPath: boolean
  displayRows: GanttDisplayRow[]
  selectedItem: GanttComputedTask | null
  expandedSubtaskParents: Set<string>
  teamMembers: TeamMember[]
  onSelectTask: (taskId: string) => void
  onEditTask: (task: Task) => void
  onToggleSubtaskExpand: (taskId: string) => void
}

export const GanttSidebar: React.FC<GanttSidebarProps> = ({
  isDark,
  showCosts,
  showCriticalPath,
  displayRows,
  selectedItem,
  expandedSubtaskParents,
  teamMembers,
  onSelectTask,
  onEditTask,
  onToggleSubtaskExpand,
}) => {
  const gridColsClass = showCosts
    ? 'lg:grid-cols-[1.65fr_1fr_0.82fr_0.45fr_0.75fr]'
    : 'lg:grid-cols-[1.75fr_1fr_0.85fr_0.45fr]'

  return (
    <div
      className={`sticky left-0 z-30 flex-shrink-0 border-r shadow-[4px_0_12px_-4px_rgba(15,23,42,0.08)] ${
        showCosts
          ? 'w-[180px] sm:w-[250px] md:w-[340px] lg:w-[430px] xl:w-[475px]'
          : 'w-[180px] sm:w-[250px] md:w-[330px] lg:w-[380px] xl:w-[410px]'
      } ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'}`}
    >
      {/* Table Header */}
      <div
        style={{ height: HEADER_HEIGHT }}
        className={`sticky top-0 z-40 grid items-center px-3 sm:px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${gridColsClass} ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
        }`}
      >
        <span>Axe &amp; Tâche</span>
        <span className="hidden md:block">Responsable</span>
        <span className="hidden sm:block">Statut</span>
        <span className="hidden md:block text-right">%</span>
        {showCosts && <span className="hidden lg:block text-right">Coût HT</span>}
      </div>

      {/* Table Rows (tâches + sous-tâches déroulées) */}
      <div>
        {displayRows.map((row) => {
          if (row.kind === 'subtask') {
            const { parent, subtask, subIndex } = row
            const subAssignee = subtask.assigneeId
              ? teamMembers.find((m) => m.id === subtask.assigneeId)
              : null
            return (
              <div
                key={`subrow-${parent.id}-${subtask.id}`}
                style={{ height: ROW_HEIGHT }}
                onClick={() => onSelectTask(parent.id)}
                onDoubleClick={() => onEditTask(parent.task)}
                className={`group grid items-center px-3 sm:px-4 text-xs border-b transition-colors cursor-pointer grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${gridColsClass} ${
                  isDark
                    ? 'border-slate-800/70 bg-slate-900/95 hover:bg-slate-800/60'
                    : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 pl-5 pr-1.5">
                  <CornerDownRight size={11} className="text-indigo-400 flex-shrink-0" />
                  <span
                    className={`truncate text-[11px] ${
                      subtask.completed
                        ? 'line-through text-slate-400'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                    title={`${parent.code}.${subIndex + 1} ${subtask.title}`}
                  >
                    {subtask.title}
                  </span>
                </div>

                <div className="hidden md:flex items-center gap-1.5 min-w-0 pr-1">
                  {subAssignee ? (
                    <span className="text-[11px] truncate text-slate-500 dark:text-slate-400">
                      {subAssignee.name.split(' ')[0]}
                    </span>
                  ) : subtask.assigneeId ? (
                    <span className="text-[11px] truncate text-slate-500 dark:text-slate-400">
                      {subtask.assigneeId}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">—</span>
                  )}
                </div>

                <div className="hidden sm:block min-w-0">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      subtask.completed
                        ? isDark
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isDark
                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                          : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {subtask.completed ? 'Terminé' : 'À faire'}
                  </span>
                </div>

                <div className="hidden md:block text-right text-[11px] font-mono text-slate-500">
                  {subtask.completed ? '100%' : '0%'}
                </div>

                {showCosts && (
                  <div className="hidden lg:block text-right text-[11px] font-mono text-slate-400">
                    {subtask.estimatedHours ? `${subtask.estimatedHours} h` : '—'}
                  </div>
                )}
              </div>
            )
          }

          const { item } = row
          const isSelected = selectedItem?.id === item.id
          const dotCritical = showCriticalPath && item.isCritical
          const subCount = item.task.subtasks?.length ?? 0
          const isExpanded = expandedSubtaskParents.has(item.id)

          return (
            <div
              key={item.id}
              style={{ height: ROW_HEIGHT }}
              onClick={() => onSelectTask(item.id)}
              onDoubleClick={() => onEditTask(item.task)}
              className={`group grid items-center px-3 sm:px-4 text-xs border-b transition-colors cursor-pointer grid-cols-[1fr] sm:grid-cols-[1.5fr_0.85fr] md:grid-cols-[1.5fr_0.95fr_0.8fr_0.45fr] ${gridColsClass} ${
                isDark ? 'border-slate-800/80' : 'border-slate-100'
              } ${
                isSelected
                  ? isDark
                    ? 'bg-indigo-950/60'
                    : 'bg-indigo-50/80'
                  : isDark
                    ? 'bg-slate-900 hover:bg-slate-800/70'
                    : 'bg-white hover:bg-slate-50'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 min-w-0 pr-1.5 ${
                  item.depth > 0 ? 'pl-3' : ''
                }`}
              >
                {subCount > 0 ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleSubtaskExpand(item.id)
                    }}
                    title={isExpanded ? 'Replier les sous-tâches' : 'Dérouler les sous-tâches'}
                    className="p-0.5 rounded hover:bg-indigo-500/15 text-indigo-500 flex-shrink-0 cursor-pointer"
                  >
                    {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                ) : item.isMilestone ? (
                  <span className="w-2.5 h-2.5 rotate-45 bg-rose-600 flex-shrink-0" />
                ) : item.depth > 0 ? (
                  <CornerDownRight size={12} className="text-slate-400 flex-shrink-0" />
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      dotCritical ? 'bg-rose-500' : 'bg-blue-500'
                    }`}
                  />
                )}
                <span
                  className={`truncate ${
                    item.isSummary || item.depth === 0
                      ? 'font-semibold'
                      : 'font-normal text-slate-600 dark:text-slate-300'
                  }`}
                  title={`${item.code} ${item.title}`}
                >
                  {item.depth === 0 ? `${item.code} ${item.title}` : item.title}
                </span>
                {subCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-500 text-[10px] font-bold flex-shrink-0">
                    {subCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEditTask(item.task)
                  }}
                  title="Modifier la tâche (dates, contraintes, sous-tâches, équipe)"
                  className="opacity-50 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-indigo-500 transition-opacity cursor-pointer flex-shrink-0"
                >
                  <Pencil size={11} />
                </button>
              </div>

              <div className="hidden md:flex items-center gap-1.5 min-w-0 pr-1">
                {item.isMilestone ? (
                  <span className="text-slate-400">—</span>
                ) : item.assignee ? (
                  <>
                    <span
                      className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${getAvatarTone(
                        item.assignee.id
                      )}`}
                    >
                      {getInitials(item.assignee.name)}
                    </span>
                    <span className="text-[11px] truncate text-slate-600 dark:text-slate-300">
                      {item.assignee.name.split(' ')[0]}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-slate-400 italic truncate">
                    Non assigné
                  </span>
                )}
              </div>

              <div className="hidden sm:block min-w-0">
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border truncate max-w-full ${getStatusBadgeClass(
                    item.status,
                    isDark
                  )}`}
                >
                  {item.status}
                </span>
              </div>

              <div
                className={`hidden md:block text-right text-[11px] font-mono ${
                  item.isSummary ? 'font-bold' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.isMilestone ? '—' : `${item.progress}%`}
              </div>

              {showCosts && (
                <div
                  className={`hidden lg:block text-right text-[11px] font-mono ${
                    item.isSummary
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {formatCurrencyHT(item.costInternalHT)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
