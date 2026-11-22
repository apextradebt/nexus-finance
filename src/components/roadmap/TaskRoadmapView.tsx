import React from 'react'
import { useRoadmap } from '../../context/RoadmapContext'
import { TaskColumn } from './TaskColumn'
import type { TimelineColumnId, Task } from '../../types/roadmap'

interface TaskRoadmapViewProps {
  theme?: 'light' | 'dark'
}

const TIMELINE_COLUMNS: { id: TimelineColumnId; title: string }[] = [
  { id: 'unplanned', title: 'À planifier' },
  { id: 'this_week', title: 'Cette semaine' },
  { id: 'next_week', title: 'Semaine prochaine' },
  { id: 'this_month', title: 'Ce mois-ci' },
  { id: 'done', title: 'Terminé' }
]

export const TaskRoadmapView: React.FC<TaskRoadmapViewProps> = ({ theme = 'light' }) => {
  const {
    activeProjectTasks,
    tags,
    teamMembers,
    setEditingTask,
    moveTask,
    createTask
  } = useRoadmap()

  const handleTaskClick = (task: Task) => {
    setEditingTask(task)
  }

  const handleDropTask = (taskId: string, targetColId: TimelineColumnId) => {
    moveTask(taskId, targetColId)
  }

  const handleQuickAddTask = (colId: TimelineColumnId) => {
    const newTask = createTask('Nouvelle tâche', colId)
    setEditingTask(newTask)
  }

  return (
    <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
      <div className="flex gap-4 min-w-[1300px] h-full items-start">
        {TIMELINE_COLUMNS.map((col) => {
          const colTasks = activeProjectTasks
            .filter((t) => t.columnId === col.id)
            .sort((a, b) => a.order - b.order)

          return (
            <TaskColumn
              key={col.id}
              id={col.id}
              title={col.title}
              tasks={colTasks}
              tags={tags}
              teamMembers={teamMembers}
              onTaskClick={handleTaskClick}
              onDropTask={handleDropTask}
              onQuickAddTask={handleQuickAddTask}
              theme={theme}
            />
          )
        })}
      </div>
    </div>
  )
}
