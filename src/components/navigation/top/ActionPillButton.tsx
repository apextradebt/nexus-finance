import React from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'

interface ActionPillButtonProps {
  label: string
  arrowPosition?: 'left' | 'right'
  onClick?: () => void
  theme?: 'light' | 'dark'
}

/**
 * ActionPillButton — a soft pill button with a pastel-coral
 * diagonal arrow icon that adapts cleanly to light/dark mode.
 */
export const ActionPillButton: React.FC<ActionPillButtonProps> = ({
  label,
  arrowPosition = 'left',
  onClick,
  theme = 'light',
}) => {
  const isDark = theme === 'dark'

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full
                 text-[13px] font-medium transition-all duration-300 cursor-pointer
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
                 motion-reduce:transition-none ${
                   isDark
                     ? 'bg-slate-900/80 border border-slate-700/60 text-slate-100 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.4)] hover:bg-slate-800/90 hover:border-slate-600 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-slate-950'
                     : 'bg-white/90 backdrop-blur-md text-[#1E293B] shadow-[0_2px_12px_rgba(0,0,0,0.06)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.1)] focus-visible:ring-[#1E293B]/30 focus-visible:ring-offset-2'
                 }`}
    >
      {arrowPosition === 'left' && (
        <span
          className={`flex items-center justify-center w-5 h-5 rounded-full transition-colors ${
            isDark ? 'bg-[#F87171]/20 text-[#FCA5A5]' : 'bg-[#FECACA]/60 text-[#F87171]'
          }`}
        >
          <ArrowUpRight size={12} strokeWidth={2.5} />
        </span>
      )}
      <span>{label}</span>
      {arrowPosition === 'right' && (
        <span
          className={`flex items-center justify-center w-5 h-5 rounded-full transition-colors ${
            isDark ? 'bg-[#F87171]/20 text-[#FCA5A5]' : 'bg-[#FECACA]/60 text-[#F87171]'
          }`}
        >
          <ArrowUpRight size={12} strokeWidth={2.5} />
        </span>
      )}
    </motion.button>
  )
}
