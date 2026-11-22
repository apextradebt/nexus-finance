import React from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'

interface TaskItemRowProps {
  label: string
  checked: boolean
  accentColor: string
  onToggle: () => void
  theme?: 'light' | 'dark'
}

/**
 * TaskItemRow — an individual task row with a toggleable rounded
 * checkbox, label text, and a small pastel accent pill on the right.
 */
export const TaskItemRow: React.FC<TaskItemRowProps> = ({
  label,
  checked,
  accentColor,
  onToggle,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-full
                 transition-all duration-200 cursor-pointer text-left
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1
                 motion-reduce:transition-none ${
                   isDark
                     ? checked
                       ? 'bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)] focus-visible:ring-emerald-400'
                       : 'bg-slate-800/70 border border-slate-700/50 text-slate-200 hover:bg-slate-800/90 focus-visible:ring-slate-400'
                     : checked
                     ? 'bg-[#D1FAE5]/70 text-[#047857] focus-visible:ring-[#1E293B]/20'
                     : 'bg-[#F3F4F6]/80 hover:bg-[#E5E7EB]/70 text-[#1E293B] focus-visible:ring-[#1E293B]/20'
                 }`}
    >
      {/* Checkbox circle */}
      <span
        className={`flex-shrink-0 flex items-center justify-center w-5 h-5 rounded-full
                   border-2 transition-colors duration-200 ${
                     checked
                       ? 'bg-[#6EE7B7] border-[#6EE7B7]'
                       : isDark
                       ? 'border-slate-500 bg-slate-900'
                       : 'border-[#CBD5E1] bg-white'
                   }`}
        aria-hidden="true"
      >
        {checked && <Check size={12} strokeWidth={3} className="text-white" />}
      </span>

      {/* Label */}
      <span
        className={`flex-1 text-[13px] font-medium transition-colors duration-200 ${
          checked
            ? isDark
              ? 'text-emerald-300 line-through decoration-emerald-500/60'
              : 'text-[#047857] line-through decoration-[#6EE7B7]/60'
            : isDark
            ? 'text-slate-100'
            : 'text-[#1E293B]'
        }`}
      >
        {label}
      </span>

      {/* Accent dot */}
      <span
        className="flex-shrink-0 w-2.5 h-2.5 rounded-full"
        style={{
          backgroundColor: accentColor,
          boxShadow: isDark ? `0 0 8px ${accentColor}` : undefined,
        }}
        aria-hidden="true"
      />
    </motion.button>
  )
}
