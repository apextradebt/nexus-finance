import React from 'react'
import { Loader2 } from 'lucide-react'
import { useRoadmap } from '../../context/RoadmapContext'
import { TaskColumn } from './TaskColumn'
import type { TimelineColumnId, Task } from '../../types/roadmap'

interface TaskRoadmapViewProps {
  theme?: 'light' | 'dark'
}

export const TaskRoadmapView: React.FC<TaskRoadmapViewProps> = ({
  theme = 'light',
}) => {
  const {
    columns,
    activeProjectTasks,
    tags,
    teamMembers,
    isLoadingBoard,
    setEditingTask,
    moveTask,
    createTask,
  } = useRoadmap()

  const isDark = theme === 'dark'

  const handleTaskClick = (task: Task) => {
    setEditingTask(task)
  }

  const handleDropTask = (taskId: string, targetColId: TimelineColumnId) => {
    void moveTask(taskId, targetColId)
  }

  const handleQuickAddTask = async (colId: TimelineColumnId) => {
    const newTask = await createTask('Nouvelle tâche', colId)
    if (newTask) {
      setEditingTask(newTask)
    }
  }

  if (isLoadingBoard && activeProjectTasks.length === 0) {
    return (
      <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
        <div className="flex gap-4 min-w-[1300px] h-full items-start">
          {columns.map((col) => (
            <div
              key={`${col.id}-${col.stackId}`}
              className={`flex flex-col flex-1 min-w-[260px] max-w-[320px] rounded-3xl p-4 border backdrop-blur-md ${
                isDark
                  ? 'bg-slate-900/60 border-slate-700/50 text-slate-300'
                  : 'bg-white/80 border-slate-150 text-slate-600 shadow-[0_4px_20px_rgba(0,0,0,0.03)]'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-[13px] font-bold">{col.title}</span>
                <Loader2 size={14} className="animate-spin text-indigo-500" />
              </div>
              <div className="space-y-2.5">
                <div
                  className={`h-20 rounded-2xl animate-pulse ${
                    isDark ? 'bg-slate-800/70' : 'bg-slate-100'
                  }`}
                />
                <div
                  className={`h-16 rounded-2xl animate-pulse ${
                    isDark ? 'bg-slate-800/40' : 'bg-slate-100/70'
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
      <div className="flex gap-4 min-w-[1300px] h-full items-start">
        {columns.map((col) => {
          const colTasks = activeProjectTasks
            .filter((t) => t.columnId === col.id)
            .sort((a, b) => a.order - b.order)

          return (
            <TaskColumn
              key={`${col.id}-${col.stackId}`}
              id={col.id}
              title={col.title}
              tasks={colTasks}
              tags={tags}
              teamMembers={teamMembers}
              onTaskClick={handleTaskClick}
              onDropTask={handleDropTask}
              onQuickAddTask={(colId) => void handleQuickAddTask(colId)}
              theme={theme}
            />
          )
        })}
      </div>
    </div>
  )
}
