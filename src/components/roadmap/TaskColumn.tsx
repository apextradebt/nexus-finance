import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Task, TimelineColumnId, Tag, TeamMember } from '../../types/roadmap'
import { TaskCard } from './TaskCard'

interface TaskColumnProps {
  id: TimelineColumnId
  stackId?: number
  title: string
  tasks: Task[]
  tags: Tag[]
  teamMembers: TeamMember[]
  onTaskClick: (task: Task) => void
  onDropTask: (taskId: string, targetColId: TimelineColumnId, targetStackId?: number) => void
  onQuickAddTask: (colId: TimelineColumnId, stackId?: number) => void
  theme?: 'light' | 'dark'
}

export const TaskColumn: React.FC<TaskColumnProps> = ({
  id,
  stackId,
  title,
  tasks,
  tags,
  teamMembers,
  onTaskClick,
  onDropTask,
  onQuickAddTask,
  theme = 'light'
}) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const isDark = theme === 'dark'

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const taskId = e.dataTransfer.getData('text/plain')
    if (taskId) {
      onDropTask(taskId, id, stackId)
    }
  }

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId)
    e.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col flex-1 min-w-[260px] h-full max-w-[320px] rounded-3xl p-3.5 transition-all duration-200 border ${isDragOver
        ? isDark
          ? 'bg-slate-800/80 border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl'
          : 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-400/30 shadow-xl'
        : isDark
          ? 'bg-slate-900/60 border-slate-700/50 backdrop-blur-md'
          : 'bg-white/80 border-slate-150 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.03)]'
        }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-2 py-1.5 mb-3">
        <div className="flex items-center gap-2">
          {theme === 'dark' ? (
            <h2 className="text-[13px] font-bold text-white tracking-tight">
              {title}
            </h2>
          ) : (
            <h2 className="text-[13px] font-bold text-black tracking-tight">
              {title}
            </h2>
          )}

          <span
            className={`flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold ${isDark
              ? 'bg-slate-800 text-slate-300'
              : 'bg-slate-100 text-slate-600'
              }`}
          >
            {tasks.length}
          </span>
        </div>

        {/* Quick add button */}
        <button
          type="button"
          onClick={() => onQuickAddTask(id, stackId)}
          title={`Ajouter dans "${title}"`}
          className="p-1 rounded-full text-slate-400 hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Task List container */}
      <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto max-h-[calc(100vh-390px)] pr-1 custom-scrollbar">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            tags={tags}
            teamMembers={teamMembers}
            onClick={() => onTaskClick(task)}
            onDragStart={handleDragStart}
            theme={theme}
          />
        ))}

        {tasks.length === 0 && (
          <div
            className={`flex flex-col items-center justify-center py-8 rounded-2xl border-2 border-dashed text-xs text-center transition-colors ${isDragOver
              ? 'border-indigo-400 bg-indigo-50/20 text-indigo-500'
              : isDark
                ? 'border-slate-800 text-slate-500'
                : 'border-slate-200 text-slate-400'
              }`}
          >
            <span>Déposer une tâche ici</span>
          </div>
        )}
      </div>

      {/* Bottom quick add button */}
      <button
        type="button"
        onClick={() => onQuickAddTask(id, stackId)}
        className={`w-full mt-3 py-2 px-3 flex items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${isDark
          ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          : 'text-slate-500 hover:text-[#111827] hover:bg-slate-100/80'
          }`}
      >
        <Plus size={13} />
        <span>Ajouter une tâche</span>
      </button>
    </div>
  )
}
