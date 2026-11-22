import React from 'react'
import { motion } from 'framer-motion'
import { AlignLeft, Calendar } from 'lucide-react'
import type { Task, Tag, TeamMember } from '../../types/roadmap'
import { getPastelTagStyles, getTagCustomStyles } from '../../utils/tagStyles'

interface TaskCardProps {
  task: Task
  tags: Tag[]
  teamMembers: TeamMember[]
  onClick: () => void
  onDragStart: (e: React.DragEvent, taskId: string) => void
  theme?: 'light' | 'dark'
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  tags,
  teamMembers,
  onClick,
  onDragStart,
  theme = 'light'
}) => {
  const isDark = theme === 'dark'

  const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id))
  const assigned = teamMembers.filter((m) => task.assigneeIds.includes(m.id))

  return (
    <motion.div
      layout
      draggable
      onDragStart={(e) => onDragStart(e as unknown as React.DragEvent, task.id)}
      onClick={onClick}
      whileHover={{ y: -2, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.15 }}
      className={`group relative p-4 rounded-2xl transition-all duration-200 cursor-grab active:cursor-grabbing border ${
        isDark
          ? 'bg-slate-800/90 border-slate-700/60 text-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.3)] hover:border-slate-600 hover:shadow-[0_4px_20px_rgba(0,0,0,0.5)]'
          : 'bg-white border-slate-150 text-[#1E293B] shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-slate-300 hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]'
      }`}
    >
      {/* Pastel Tags */}
      {taskTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {taskTags.map((tag) => (
            <span
              key={tag.id}
              style={getTagCustomStyles(tag.color, isDark)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getPastelTagStyles(
                tag.color,
                isDark
              )}`}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* Task Title */}
      <h3 className="text-[13px] font-semibold leading-snug line-clamp-2 mb-3">
        {task.title}
      </h3>

      {/* Bottom Footer: Info & Avatars */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/50 text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          {/* Description presence indicator */}
          {task.description && (
            <span
              title="Cette tâche contient une description"
              className="flex items-center gap-1 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <AlignLeft size={13} />
            </span>
          )}

          {/* Due date */}
          {task.dueDate && (
            <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
              <Calendar size={12} />
              {task.dueDate}
            </span>
          )}
        </div>

        {/* Assigned Avatars */}
        <div className="flex items-center -space-x-1.5">
          {assigned.map((member) => (
            <img
              key={member.id}
              src={member.avatar}
              alt={member.name}
              title={`${member.name} (${member.role})`}
              className="w-5 h-5 rounded-full object-cover ring-2 ring-white dark:ring-slate-800"
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}
