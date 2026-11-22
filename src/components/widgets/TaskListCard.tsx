import React, { useState } from 'react'
import { TaskItemRow } from './TaskItemRow'

interface TaskListCardProps {
  theme?: 'light' | 'dark'
}

interface Task {
  id: string
  label: string
  checked: boolean
  accentColor: string
}

const initialTasks: Task[] = [
  {
    id: '1',
    label: 'Valider devis client Nexus',
    checked: true,
    accentColor: '#6EE7B7', // Mint green
  },
  {
    id: '2',
    label: 'Révision budget trimestriel',
    checked: false,
    accentColor: '#93C5FD', // Pastel blue
  },
  {
    id: '3',
    label: 'Lancer simulation croissance',
    checked: false,
    accentColor: '#C4B5FD', // Lavender
  },
  {
    id: '4',
    label: 'Vérifier conformité e-Invoicing',
    checked: false,
    accentColor: '#FCA5A5', // Pastel coral
  },
]

/**
 * TaskListCard — floating frosted card containing a task checklist.
 * Each row is interactive and can be toggled checked/unchecked.
 */
export const TaskListCard: React.FC<TaskListCardProps> = ({ theme = 'light' }) => {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const isDark = theme === 'dark'

  const handleToggle = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, checked: !t.checked } : t))
    )
  }

  return (
    <div
      className={`flex flex-col rounded-[36px] backdrop-blur-md p-6 min-h-[280px] transition-colors duration-300 ${
        isDark
          ? 'bg-slate-900/85 border border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-white/85 shadow-[0_8px_32px_rgba(0,0,0,0.06)]'
      }`}
    >
      <h2
        className={`text-[15px] font-semibold mb-4 transition-colors ${
          isDark ? 'text-white' : 'text-[#1E293B]'
        }`}
      >
        Tâches à faire
      </h2>

      <div className="flex flex-col gap-2.5">
        {tasks.map((task) => (
          <TaskItemRow
            key={task.id}
            label={task.label}
            checked={task.checked}
            accentColor={task.accentColor}
            onToggle={() => handleToggle(task.id)}
            theme={theme}
          />
        ))}
      </div>
    </div>
  )
}
