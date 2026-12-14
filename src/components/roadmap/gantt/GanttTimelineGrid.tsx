import React from 'react'
import type { Task } from '../../../types/roadmap'
import type { GanttComputedTask } from './ganttEngine'
import {
  HEADER_HEIGHT,
  ROW_HEIGHT,
  type GanttDisplayRow,
  type GanttDragState,
  type TimelineColumn,
} from './ganttViewHelpers'

interface GanttTimelineGridProps {
  isDark: boolean
  columns: TimelineColumn[]
  displayRows: GanttDisplayRow[]
  allItems: GanttComputedTask[]
  rowIndexMap: Map<string, number>
  selectedItem: GanttComputedTask | null
  pxPerDay: number
  totalTimelineWidth: number
  todayX: number
  dayToX: (day: number) => number
  showCriticalPath: boolean
  showBaseline: boolean
  onSelectTask: (taskId: string) => void
  onEditTask: (task: Task) => void
  onEditGanttItem: (item: GanttComputedTask) => void
  onStartDrag: (state: GanttDragState) => void
}

export const GanttTimelineGrid: React.FC<GanttTimelineGridProps> = ({
  isDark,
  columns,
  displayRows,
  allItems,
  rowIndexMap,
  selectedItem,
  pxPerDay,
  totalTimelineWidth,
  todayX,
  dayToX,
  showCriticalPath,
  showBaseline,
  onSelectTask,
  onEditTask,
  onEditGanttItem,
  onStartDrag,
}) => (
  <div style={{ width: totalTimelineWidth }} className="relative flex-shrink-0">
    {/* Timeline Header */}
    <div
      style={{ height: HEADER_HEIGHT }}
      className={`sticky top-0 z-20 flex border-b ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
      }`}
    >
      {columns.map((col) => {
        const colWidth = Math.round((col.endDay - col.startDay) * pxPerDay)
        return (
          <div
            key={col.key}
            style={{ width: colWidth }}
            className={`flex-shrink-0 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider text-slate-400 border-r ${
              isDark ? 'border-slate-800/80' : 'border-slate-100'
            }`}
          >
            <span className="truncate px-1">{col.label}</span>
          </div>
        )
      })}
    </div>

    {/* Timeline Body */}
    <div className="relative" style={{ height: displayRows.length * ROW_HEIGHT }}>
      {/* Vertical column grid lines */}
      {columns.map((col) => {
        const left = dayToX(col.startDay)
        const width = Math.round((col.endDay - col.startDay) * pxPerDay)
        return (
          <div
            key={`grid-${col.key}`}
            style={{ left, width, height: '100%' }}
            className={`pointer-events-none absolute top-0 border-r ${
              isDark ? 'border-slate-800/60' : 'border-slate-100'
            }`}
          />
        )
      })}

      {/* Horizontal row dividers */}
      {displayRows.map((row, idx) => {
        const rowKey =
          row.kind === 'task'
            ? `row-bg-${row.item.id}`
            : `row-bg-sub-${row.parent.id}-${row.subtask.id}`
        const taskId = row.kind === 'task' ? row.item.id : row.parent.id
        return (
          <div
            key={rowKey}
            style={{ top: idx * ROW_HEIGHT, height: ROW_HEIGHT }}
            onClick={() => onSelectTask(taskId)}
            className={`absolute left-0 right-0 border-b ${
              isDark ? 'border-slate-800/70' : 'border-slate-100'
            } ${
              row.kind === 'subtask'
                ? isDark
                  ? 'bg-slate-800/25'
                  : 'bg-slate-50/50'
                : selectedItem?.id === taskId
                  ? isDark
                    ? 'bg-indigo-950/20'
                    : 'bg-indigo-50/30'
                  : ''
            }`}
          />
        )
      })}

      {/* Today vertical red line + "Auj." pill */}
      {todayX >= 0 && todayX <= totalTimelineWidth && (
        <div
          style={{ left: todayX }}
          className="pointer-events-none absolute top-0 bottom-0 z-10"
        >
          <div className="w-[1.5px] h-full bg-rose-500/80" />
          <span className="absolute top-1 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold shadow-sm">
            Auj.
          </span>
        </div>
      )}

      {/* SVG Dependency Connectors */}
      <svg
        className="pointer-events-none absolute inset-0 z-10"
        width={totalTimelineWidth}
        height={displayRows.length * ROW_HEIGHT}
      >
        {displayRows.map((row, rowIdx) => {
          if (row.kind === 'subtask') {
            const pIdx = rowIndexMap.get(row.parent.id)
            if (pIdx === undefined) return null
            const pX = dayToX(row.parent.startDay) + 8
            const pY = pIdx * ROW_HEIGHT + ROW_HEIGHT / 2
            const sX = dayToX(row.startDay)
            const sY = rowIdx * ROW_HEIGHT + ROW_HEIGHT / 2
            return (
              <path
                key={`sub-hier-${row.parent.id}-${row.subtask.id}`}
                d={`M ${pX} ${pY + 12} L ${pX} ${sY} L ${sX - 4} ${sY}`}
                fill="none"
                stroke={isDark ? '#6366F1' : '#A5B4FC'}
                strokeWidth={1.2}
                strokeDasharray="3 2"
              />
            )
          }

          const succ = row.item
          const succY = rowIdx * ROW_HEIGHT + ROW_HEIGHT / 2
          const succX = dayToX(succ.startDay)

          const lines: React.ReactNode[] = []
          if (succ.parentId && rowIndexMap.has(succ.parentId)) {
            const pIdx = rowIndexMap.get(succ.parentId)!
            const parentItem = allItems.find((x) => x.id === succ.parentId)
            if (parentItem) {
              const pX = dayToX(parentItem.startDay) + 8
              const pY = pIdx * ROW_HEIGHT + ROW_HEIGHT / 2
              lines.push(
                <path
                  key={`hier-${parentItem.id}-${succ.id}`}
                  d={`M ${pX} ${pY + 12} L ${pX} ${succY} L ${succX - 4} ${succY}`}
                  fill="none"
                  stroke={isDark ? '#475569' : '#CBD5E1'}
                  strokeWidth={1.2}
                />
              )
            }
          }

          succ.dependencies.forEach((dep) => {
            const predIdx = rowIndexMap.get(dep.predecessorId)
            if (predIdx === undefined) return
            const pred = allItems.find((x) => x.id === dep.predecessorId)
            if (!pred) return
            const predX =
              dep.type === 'SS' ? dayToX(pred.startDay) : dayToX(pred.endDay)
            const predY = predIdx * ROW_HEIGHT + ROW_HEIGHT / 2
            const isCritEdge = showCriticalPath && pred.isCritical && succ.isCritical
            const isConflictEdge = dep.type === 'FS' && succ.startDay < pred.endDay
            const stroke = isConflictEdge
              ? '#E11D48'
              : isCritEdge
                ? isDark
                  ? '#FB7185'
                  : '#94A3B8'
                : isDark
                  ? '#475569'
                  : '#CBD5E1'

            const midX = predX + 10
            const targetX = succ.isMilestone ? succX - 10 : succX - 4
            const pathD =
              targetX >= midX
                ? `M ${predX + 2} ${predY} L ${midX} ${predY} L ${midX} ${succY} L ${targetX} ${succY}`
                : `M ${predX + 2} ${predY} L ${midX} ${predY} L ${midX} ${
                    predY + (succY > predY ? 16 : -16)
                  } L ${targetX - 10} ${
                    predY + (succY > predY ? 16 : -16)
                  } L ${targetX - 10} ${succY} L ${targetX} ${succY}`

            lines.push(
              <path
                key={`dep-${pred.id}-${succ.id}`}
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeWidth={isConflictEdge ? 2 : 1.4}
                strokeDasharray={isConflictEdge ? '4 2' : undefined}
              />
            )
          })

          return lines
        })}
      </svg>

      {/* Task Bars, Subtask Bars & Baseline Bars */}
      {displayRows.map((row, idx) => {
        const rowTop = idx * ROW_HEIGHT

        if (row.kind === 'subtask') {
          const subLeft = dayToX(row.startDay)
          const subWidth = Math.max(24, Math.round(row.durationDays * pxPerDay))
          return (
            <div
              key={`subbar-${row.parent.id}-${row.subtask.id}`}
              style={{
                top: rowTop + 14,
                left: subLeft,
                width: subWidth,
                height: ROW_HEIGHT - 28,
              }}
              onDoubleClick={() => onEditTask(row.parent.task)}
              title={`${row.subtask.title} (${row.durationDays} j${
                row.subtask.estimatedHours ? ` · ${row.subtask.estimatedHours} h` : ''
              })`}
              className={`absolute z-20 rounded-lg flex items-center px-2 text-[10px] font-semibold shadow-2xs cursor-pointer ${
                row.subtask.completed
                  ? 'bg-emerald-500/85 text-white'
                  : isDark
                    ? 'bg-indigo-500/75 text-white'
                    : 'bg-indigo-500/85 text-white'
              }`}
            >
              <span className="truncate">{row.subtask.title}</span>
            </div>
          )
        }

        const { item } = row
        const barLeft = dayToX(item.startDay)
        const barWidth = Math.max(26, Math.round(item.durationDays * pxPerDay))
        const isCritHighlight = showCriticalPath && item.isCritical
        const isSelected = selectedItem?.id === item.id

        const baseLeft = dayToX(item.baselineStartDay)
        const baseWidth = Math.max(
          18,
          Math.round((item.baselineEndDay - item.baselineStartDay) * pxPerDay)
        )

        if (item.isMilestone) {
          return (
            <div
              key={`bar-${item.id}`}
              style={{
                top: rowTop + ROW_HEIGHT / 2 - 11,
                left: barLeft - 11,
              }}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelectTask(item.id)
                onStartDrag({
                  taskId: item.id,
                  mode: 'move',
                  originX: e.clientX,
                  initialStartDay: item.startDay,
                  initialDuration: 0,
                  deltaDays: 0,
                })
              }}
              onDoubleClick={() => onEditGanttItem(item)}
              className="absolute z-20 flex items-center gap-2 cursor-grab active:cursor-grabbing"
              title={`${item.code} ${item.title} (Jalon · ${item.startDate})`}
            >
              <span className="text-[10px] font-bold text-rose-600 -ml-6">0 j</span>
              <div
                className={`w-5 h-5 rotate-45 bg-rose-600 shadow-md transition-transform ${
                  isSelected ? 'scale-110 ring-2 ring-rose-300' : ''
                }`}
              />
            </div>
          )
        }

        const barColorClass =
          item.status === 'Terminé'
            ? 'bg-emerald-700 text-white'
            : item.status === 'En cours'
              ? 'bg-blue-600 text-white'
              : isDark
                ? 'bg-slate-700 text-slate-100'
                : 'bg-slate-200/90 text-slate-700'

        return (
          <React.Fragment key={`bar-${item.id}`}>
            {showBaseline && (
              <div
                style={{
                  top: rowTop + ROW_HEIGHT - 10,
                  left: baseLeft,
                  width: baseWidth,
                }}
                className="pointer-events-none absolute h-1.5 rounded-full bg-slate-400/50 dark:bg-slate-500/50 z-10"
                title={`Baseline : ${item.baselineStart} → ${item.baselineEnd}`}
              />
            )}

            <div
              style={{
                top: rowTop + 10,
                left: barLeft,
                width: barWidth,
                height: ROW_HEIGHT - 20,
              }}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelectTask(item.id)
                if (item.isSummary) return
                onStartDrag({
                  taskId: item.id,
                  mode: 'move',
                  originX: e.clientX,
                  initialStartDay: item.startDay,
                  initialDuration: item.durationDays,
                  deltaDays: 0,
                })
              }}
              onDoubleClick={() => onEditGanttItem(item)}
              title={`${item.code} ${item.title} (${item.durationDays} j · ${item.startDate} → ${item.endDate}) — Glisser pour déplacer, double-clic pour éditer`}
              className={`group/bar absolute z-20 rounded-xl flex items-center justify-center text-[11px] font-bold shadow-xs transition-shadow ${barColorClass} ${
                item.isSummary ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
              } ${
                item.hasConflict
                  ? 'ring-2 ring-rose-500 ring-offset-1 dark:ring-offset-slate-900'
                  : isCritHighlight
                    ? 'ring-[1.5px] ring-rose-500/90 ring-offset-1 dark:ring-offset-slate-900'
                    : isSelected
                      ? 'ring-2 ring-indigo-400'
                      : ''
              }`}
            >
              <span className="truncate px-2">{item.durationDays} j</span>

              {item.isSummary && barWidth > 54 && (
                <span className="absolute right-2 w-4 h-4 rounded-full bg-white text-blue-700 text-[9px] font-black flex items-center justify-center shadow-xs">
                  S
                </span>
              )}

              {!item.isSummary && (
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    onSelectTask(item.id)
                    onStartDrag({
                      taskId: item.id,
                      mode: 'resize',
                      originX: e.clientX,
                      initialStartDay: item.startDay,
                      initialDuration: item.durationDays,
                      deltaDays: 0,
                    })
                  }}
                  title="Étirer pour modifier la durée"
                  className="absolute right-0 top-0 bottom-0 w-2.5 cursor-ew-resize rounded-r-xl hover:bg-black/20"
                />
              )}
            </div>
          </React.Fragment>
        )
      })}
    </div>
  </div>
)
