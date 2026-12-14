import React from 'react'
import { GanttTaskModal } from './gantt/GanttTaskModal'
import { GanttToolbar } from './gantt/GanttToolbar'
import { GanttDecisionsBar } from './gantt/GanttDecisionsBar'
import { GanttEmptyState } from './gantt/GanttEmptyState'
import { GanttSidebar } from './gantt/GanttSidebar'
import { GanttTimelineGrid } from './gantt/GanttTimelineGrid'
import { GanttInspectorFooter } from './gantt/GanttInspectorFooter'
import { useGanttHandlers } from './gantt/useGanttHandlers'

interface GanttViewProps {
  theme?: 'light' | 'dark'
}

export const GanttView: React.FC<GanttViewProps> = ({ theme = 'light' }) => {
  const isDark = theme === 'dark'
  const gantt = useGanttHandlers()

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 min-w-0 w-full rounded-3xl border overflow-hidden backdrop-blur-md ${
        isDark
          ? 'bg-slate-900/90 border-slate-700/70 text-slate-100 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/95 border-slate-200/80 text-slate-800 shadow-[0_4px_24px_rgba(15,23,42,0.06)]'
      }`}
    >
      <GanttToolbar
        isDark={isDark}
        showTaskTable={gantt.showTaskTable}
        onToggleTaskTable={() => gantt.setShowTaskTable((v) => !v)}
        onSnapshotBaseline={gantt.handleSnapshotBaseline}
        onScrollToToday={() => gantt.scrollTimelineToX(gantt.todayX)}
        canUndo={gantt.canUndo}
        canRedo={gantt.canRedo}
        onUndo={gantt.handleUndo}
        onRedo={gantt.handleRedo}
        zoomMode={gantt.zoomMode}
        onZoomChange={gantt.setZoomMode}
        showCriticalPath={gantt.showCriticalPath}
        onToggleCriticalPath={() => gantt.setShowCriticalPath((v) => !v)}
        showBaseline={gantt.showBaseline}
        onToggleBaseline={() => gantt.setShowBaseline((v) => !v)}
        showCosts={gantt.showCosts}
        onToggleCosts={() => gantt.setShowCosts((v) => !v)}
      />

      <GanttDecisionsBar
        isDark={isDark}
        decisions={gantt.model.decisions}
        conflictCount={gantt.conflictCount}
        optimizationCount={gantt.optimizationCount}
        showDecisions={gantt.showDecisions}
        onToggleShowDecisions={() => gantt.setShowDecisions((v) => !v)}
        onAcceptDecision={gantt.handleAcceptDecision}
        onRejectDecision={gantt.handleRejectDecision}
      />

      {gantt.model.items.length === 0 ? (
        <GanttEmptyState
          isDark={isDark}
          isLoading={gantt.isLoadingBoard}
          isSeedingDemo={gantt.isSeedingDemo}
          onNewTask={() => gantt.setIsNewTaskModalOpen(true)}
          onGenerateSample={() => void gantt.handleGenerateSamplePlanning()}
        />
      ) : (
        <div
          ref={gantt.timelineScrollRef}
          className="flex-1 min-h-[240px] min-w-0 overflow-auto custom-scrollbar relative select-none"
        >
          <div className="flex w-max min-w-full">
            {gantt.showTaskTable && (
              <GanttSidebar
                isDark={isDark}
                showCosts={gantt.showCosts}
                showCriticalPath={gantt.showCriticalPath}
                displayRows={gantt.displayRows}
                selectedItem={gantt.selectedItem}
                expandedSubtaskParents={gantt.expandedSubtaskParents}
                teamMembers={gantt.teamMembers}
                onSelectTask={gantt.setSelectedTaskId}
                onEditTask={gantt.setEditingTask}
                onToggleSubtaskExpand={gantt.toggleSubtaskExpand}
              />
            )}

            <GanttTimelineGrid
              isDark={isDark}
              columns={gantt.columns}
              displayRows={gantt.displayRows}
              allItems={gantt.model.items}
              rowIndexMap={gantt.rowIndexMap}
              selectedItem={gantt.selectedItem}
              pxPerDay={gantt.pxPerDay}
              totalTimelineWidth={gantt.totalTimelineWidth}
              todayX={gantt.todayX}
              dayToX={gantt.dayToX}
              showCriticalPath={gantt.showCriticalPath}
              showBaseline={gantt.showBaseline}
              onSelectTask={gantt.setSelectedTaskId}
              onEditTask={gantt.setEditingTask}
              onEditGanttItem={gantt.setEditingGanttItem}
              onStartDrag={gantt.setDragState}
            />
          </div>
        </div>
      )}

      {gantt.selectedItem && (
        <GanttInspectorFooter
          isDark={isDark}
          selectedItem={gantt.selectedItem}
          allItems={gantt.model.items}
          showCosts={gantt.showCosts}
          onEditGanttItem={gantt.setEditingGanttItem}
          onSimulateDelay={gantt.handleSimulateDelay}
        />
      )}

      {gantt.editingGanttItem && (
        <GanttTaskModal
          item={gantt.editingGanttItem}
          allItems={gantt.model.items}
          theme={theme}
          onClose={() => gantt.setEditingGanttItem(null)}
          onSave={gantt.handleSaveTaskModal}
          onOpenRoadmapDrawer={() => gantt.setEditingTask(gantt.editingGanttItem!.task)}
        />
      )}
    </div>
  )
}
